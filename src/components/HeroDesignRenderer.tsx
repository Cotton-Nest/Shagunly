import React, { useMemo } from 'react';
import { Calendar, Clock, Gift } from 'lucide-react';
import { SHAGUNLY_IMAGES, type DemoWeddingData, type TenantThemeConfig, type WeddingThemeSpec } from '../data/shagunlyData';
import {
  resolveHeroDesignSpec,
  resolveHeroDividerSpec,
  resolveHeroPhotoFrameSpec,
  type HeroCountdownVariant,
  type HeroDesignSpec,
  type HeroDividerId,
  type HeroPhotoFrameId,
} from '../data/heroDesigns';
import {
  resolveWebsiteDesignPresetSpec,
  type WebsiteCompositionType,
  type WebsiteCompositionVariant,
  type WebsiteCountdownStyle,
} from '../data/websiteDesignPresets';
import type { CelebrationCountdownSnapshot, SupportedLanguageCode } from '../utils/phase5EngagementEngine';
import { tLabel } from '../utils/phase5EngagementEngine';
import { getRelativeContrastRatio } from '../utils/websiteStudioEngine';
import { computeCelebrationInitials, normalizeWebsiteIdentityConfig } from '../utils/celebrationBrandingEngine';
import {
  HeroBackgroundPattern,
  HeroDecorativeDivider,
  HeroFramedPhoto,
} from './HeroSvgMotifs';
import { LiquidAmbientCanvas } from './LiquidBackdrop';
import { OptimizedPicture } from './OptimizedPicture';
import { getImageObjectPositionCss } from '../services/cloudinary';
import {
  resolveCreativeElementLayoutProps,
  resolveCreativeTextStyleProps,
  resolveCreativeSectionStyleProps,
} from '../utils/creativeStudioEngine';

export interface HeroDesignRendererProps {
  demoData: DemoWeddingData;
  activeTheme: WeddingThemeSpec;
  resolvedConfig: TenantThemeConfig;
  celebrationCategoryTag: string;
  hideVenue: boolean;
  heroImageUrl: string;
  coupleImageUrl: string;
  headingFontClass: string;
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor: string;
  canvasBg: string;
  textColor: string;
  borderColor: string;
  animationEntranceClass: string;
  effectiveAnimationsEnabled: boolean;
  guestLang: SupportedLanguageCode;
  phase5Countdown?: CelebrationCountdownSnapshot;
  fallbackCountdownDays: number;
  fallbackCountdownHours: number;
  showCountdownBlock: boolean;
  isStudioPreview?: boolean;
  isThumbnailPreview?: boolean;
  isCompactPreview?: boolean;
  studioViewport?: 'desktop' | 'tablet' | 'mobile';
  onStudioSectionSelect?: (sectionId: 'hero') => void;
  onOpenRsvp?: () => void;
  onOpenSchedule?: () => void;
  onOpenCountdown?: () => void;
  onOpenWishlist?: () => void;
  renderOrnamentMotif?: () => React.ReactNode;
}

const OccasionKicker: React.FC<{
  treatment: HeroDesignSpec['occasionTreatment'];
  label: string;
  accentColor: string;
  darkSurface: boolean;
}> = ({ treatment, label, accentColor, darkSurface }) => {
  const col = darkSurface ? '#F6DFA8' : accentColor;
  if (treatment === 'crest-pill') {
    return (
      <span
        className="inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.22em] border"
        style={{
          color: col,
          borderColor: `${col}55`,
          backgroundColor: darkSurface ? 'rgba(255,255,255,0.08)' : `${accentColor}12`,
        }}
      >
        {label}
      </span>
    );
  }
  if (treatment === 'banner-ribbon') {
    return (
      <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.24em]" style={{ color: col }}>
        <span className="h-[1px] w-6 inline-block" style={{ backgroundColor: col }} aria-hidden="true" />
        <span>{label}</span>
        <span className="h-[1px] w-6 inline-block" style={{ backgroundColor: col }} aria-hidden="true" />
      </div>
    );
  }
  if (treatment === 'italic-serif') {
    return (
      <p className="font-serif-luxury italic text-sm sm:text-base tracking-wide" style={{ color: col }}>
        {label}
      </p>
    );
  }
  if (treatment === 'folio-rule') {
    return (
      <div
        className="inline-block pb-1 border-b text-[11px] font-bold uppercase tracking-[0.22em]"
        style={{ color: col, borderColor: `${col}66` }}
      >
        {label}
      </div>
    );
  }
  return (
    <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.26em]" style={{ color: col }}>
      {label}
    </p>
  );
};

const HeroMonogramBadge: React.FC<{
  initials: string;
  accentColor: string;
  primaryColor: string;
  darkSurface: boolean;
}> = ({ initials, accentColor, primaryColor, darkSurface }) => (
  <span
    aria-hidden="true"
    className="inline-flex items-center justify-center w-10 h-10 rounded-full border font-serif-luxury text-sm font-bold tracking-wider shadow-xs"
    style={{
      borderColor: darkSurface ? '#F3D89B' : accentColor,
      color: darkSurface ? '#FFFFFF' : primaryColor,
      backgroundColor: darkSurface ? 'rgba(20,12,14,0.45)' : 'rgba(255,255,255,0.72)',
    }}
  >
    {initials}
  </span>
);

export const HeroCountdownBlock: React.FC<{
  variant: HeroCountdownVariant | WebsiteCountdownStyle | string;
  guestLang: SupportedLanguageCode;
  phase5Countdown?: CelebrationCountdownSnapshot;
  fallbackDays: number;
  fallbackHours: number;
  accentColor: string;
  primaryColor: string;
  surfaceBg: string;
  borderColor: string;
  darkSurface: boolean;
  customHeading?: string;
  customSubtitle?: string;
}> = ({
  variant,
  guestLang,
  phase5Countdown,
  fallbackDays,
  fallbackHours,
  accentColor,
  primaryColor,
  surfaceBg,
  borderColor,
  darkSurface,
  customHeading,
  customSubtitle,
}) => {
  const days = phase5Countdown?.days ?? fallbackDays;
  const hours = phase5Countdown?.hours ?? fallbackHours;
  const minutes = phase5Countdown?.minutes ?? 0;
  const headingKey =
    phase5Countdown?.phase === 'celebration_day'
      ? 'countdown_title_today'
      : phase5Countdown?.phase === 'post_celebration'
      ? 'countdown_title_post'
      : 'countdown_title_upcoming';
  const headingLabel = customHeading || tLabel(guestLang, headingKey);
  const daysLabel = tLabel(guestLang, 'countdown_days');
  const hoursLabel = tLabel(guestLang, 'countdown_hours');
  const minutesLabel = tLabel(guestLang, 'countdown_minutes');

  if (variant === 'inline-ribbon' || variant === 'minimal-inline' || variant === 'editorial-strip') {
    const isEditorialStrip = variant === 'editorial-strip';
    return (
      <div
        aria-label={headingLabel}
        data-countdown-variant={variant}
        className={`flex flex-wrap items-center justify-center gap-3 sm:gap-5 px-4 py-2.5 mx-auto ${
          isEditorialStrip ? 'border-y w-full max-w-2xl' : 'inline-flex rounded-full border'
        }`}
        style={{
          borderColor: darkSurface ? 'rgba(243,216,155,0.4)' : borderColor,
          backgroundColor: darkSurface ? 'rgba(18,12,14,0.52)' : `${surfaceBg}DD`,
          color: darkSurface ? '#FFFFFF' : primaryColor,
        }}
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest opacity-85">
          <Clock className="w-3.5 h-3.5" style={{ color: darkSurface ? '#F3D89B' : accentColor }} />
          {headingLabel}
        </span>
        <div className="flex items-center gap-3 text-xs sm:text-sm font-bold tabular-nums">
          <span>
            {days} {daysLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {hours} {hoursLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {minutes} {minutesLabel}
          </span>
        </div>
      </div>
    );
  }

  const isFramedPillars = variant === 'arch-medals' || variant === 'framed-pillars';
  const cardBg = darkSurface ? 'rgba(18,12,14,0.62)' : surfaceBg;
  const cardBorder = darkSurface ? 'rgba(243,216,155,0.45)' : isFramedPillars ? accentColor : borderColor;
  const numColor = darkSurface ? '#F6DFA8' : primaryColor;
  const labelColor = darkSurface ? '#F5F5F4' : undefined;

  return (
    <div aria-label={headingLabel} data-countdown-variant={variant} className="space-y-2.5 text-center">
      <div
        className="text-[11px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 opacity-85"
        style={{ color: labelColor }}
      >
        <Clock className="w-3.5 h-3.5" style={{ color: darkSurface ? '#F3D89B' : accentColor }} />
        <span>{headingLabel}</span>
      </div>
      {customSubtitle && (
        <p className="text-xs opacity-75">{customSubtitle}</p>
      )}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-md mx-auto">
        {[
          { val: days, label: daysLabel },
          { val: hours, label: hoursLabel },
          { val: minutes, label: minutesLabel },
        ].map((item) => (
          <div
            key={item.label}
            className={`px-3 py-3 text-center transition-transform ${
              isFramedPillars
                ? 'rounded-t-full rounded-b-xl border-2 shadow-xs'
                : 'rounded-2xl border'
            }`}
            style={{
              backgroundColor: cardBg,
              borderColor: cardBorder,
            }}
          >
            <div className="text-2xl sm:text-3xl font-bold tabular-nums leading-none" style={{ color: numColor }}>
              {item.val}
            </div>
            <div
              className="text-[11px] font-semibold uppercase tracking-wider opacity-75 mt-1.5"
              style={{ color: labelColor }}
            >
              {item.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HeroDesignRenderer: React.FC<HeroDesignRendererProps> = ({
  demoData,
  activeTheme,
  resolvedConfig,
  celebrationCategoryTag,
  hideVenue,
  heroImageUrl,
  coupleImageUrl,
  headingFontClass,
  primaryColor,
  accentColor,
  secondaryAccentColor,
  canvasBg,
  textColor,
  borderColor,
  animationEntranceClass,
  effectiveAnimationsEnabled,
  guestLang,
  phase5Countdown,
  fallbackCountdownDays,
  fallbackCountdownHours,
  showCountdownBlock,
  isStudioPreview = false,
  isThumbnailPreview = false,
  isCompactPreview = false,
  studioViewport = 'desktop',
  onStudioSectionSelect,
  onOpenRsvp,
  onOpenSchedule,
  onOpenCountdown,
  onOpenWishlist,
  renderOrnamentMotif,
}) => {
  const creativeConfig = resolvedConfig.creativeStudio;
  const getSavedElementStyle = (elementId: string): React.CSSProperties | undefined => {
    const resolved = resolveCreativeElementLayoutProps(creativeConfig, elementId, studioViewport);
    return Object.keys(resolved.wrapperStyle).length > 0 ? resolved.wrapperStyle : undefined;
  };
  const basePhotoOverride = creativeConfig?.photoStyles?.heroImage;
  const devPhotoOverride = studioViewport
    ? creativeConfig?.deviceOverrides?.[studioViewport]?.photoStyles?.heroImage
    : undefined;
  const heroPhotoOverride =
    basePhotoOverride || devPhotoOverride
      ? { ...(basePhotoOverride || {}), ...(devPhotoOverride || {}) }
      : undefined;
  const layerMeta = creativeConfig?.layerMeta || {};
  const isLayerHidden = (layerId: string) => layerMeta[layerId]?.visible === false;

  const heroSectionStyleProps = resolveCreativeSectionStyleProps(
    creativeConfig,
    'welcome',
    studioViewport
  );
  const titleStyleProps = resolveCreativeTextStyleProps(
    creativeConfig,
    'celebrationTitle',
    studioViewport
  );
  const coupleNamesStyleProps = resolveCreativeTextStyleProps(
    creativeConfig,
    'coupleNames',
    studioViewport
  );
  const weddingDateStyleProps = resolveCreativeTextStyleProps(
    creativeConfig,
    'weddingDate',
    studioViewport
  );
  const heroTaglineStyleProps = resolveCreativeTextStyleProps(
    creativeConfig,
    'heroTagline',
    studioViewport
  );
  const welcomeNoteStyleProps = resolveCreativeTextStyleProps(
    creativeConfig,
    'welcomeNote',
    studioViewport
  );

  const spec = resolveHeroDesignSpec(
    resolvedConfig.heroDesignId,
    demoData.celebrationCategory
  );
  const designPresetSpec = resolvedConfig.designPresetId
    ? resolveWebsiteDesignPresetSpec(resolvedConfig.designPresetId)
    : undefined;
  const effectiveComposition: WebsiteCompositionType | undefined =
    (resolvedConfig.compositionType as WebsiteCompositionType | undefined) ||
    designPresetSpec?.compositionType;
  const effectiveVariant: WebsiteCompositionVariant | undefined =
    designPresetSpec?.compositionVariant;

  const coverLayout = resolvedConfig.coverLayout;
  const coverLayoutImplicitFrame: HeroPhotoFrameId | undefined =
    coverLayout === 'arch-frame'
      ? 'royal-arch'
      : coverLayout === 'palace-courtyard'
      ? 'palace-jharokha'
      : coverLayout === 'cinematic-monogram'
      ? 'full-width-cinematic'
      : coverLayout === 'asymmetric-gallery'
      ? 'layered-editorial'
      : undefined;

  const frameSpec = resolveHeroPhotoFrameSpec(
    heroPhotoOverride?.frameId ||
      resolvedConfig.heroPhotoFrameId ||
      coverLayoutImplicitFrame,
    spec.defaultFrameId
  );
  const dividerSpec = resolveHeroDividerSpec(
    resolvedConfig.heroDividerId,
    spec.defaultDividerId
  );

  const coverSrc = heroImageUrl || coupleImageUrl;
  const heroTransform = resolvedConfig.heroImageTransform;
  const fontScale = resolvedConfig.fontScale || designPresetSpec?.fontScale || 'balanced';
  const isCompactFont = fontScale === 'compact';
  const decorIntensity = resolvedConfig.heroDecorIntensity || 'balanced';
  const animatedDivider = Boolean(resolvedConfig.heroAnimatedDivider) && effectiveAnimationsEnabled;
  const isCompactMobile = isCompactPreview || (isStudioPreview && studioViewport === 'mobile');
  const showHeroCtas =
    resolvedConfig.heroCtaEnabled ?? designPresetSpec?.heroCtaEnabled ?? false;
  const showHeroQuickTiles =
    resolvedConfig.heroQuickTilesEnabled ?? designPresetSpec?.heroQuickTilesEnabled ?? false;
  const btnRadiusClass =
    resolvedConfig.buttonStyle === 'sharp'
      ? 'rounded-sm'
      : resolvedConfig.buttonStyle === 'soft-pill'
      ? 'rounded-full'
      : 'rounded-xl';
  const primaryBtnText = activeTheme.isDarkTheme ? '#171214' : '#FFFFFF';

  const identityConfig = normalizeWebsiteIdentityConfig(resolvedConfig.websiteIdentity);
  const monogramInitials = computeCelebrationInitials(
    demoData.partnerOne,
    demoData.partnerTwo,
    identityConfig.customInitials
  );

  // Assemble a guaranteed 4-photo strip with the customer's selected cover photo FIRST
  // so gallery-first, mosaic & collage designs match across thumbnails, previews, and live sites.
  const galleryHeroPhotos = useMemo(() => {
    const candidates = [
      coverSrc,
      coupleImageUrl,
      ...(demoData.gallery || []).map((g) => g.url),
      SHAGUNLY_IMAGES.demoCouple,
      SHAGUNLY_IMAGES.heroWedding,
      SHAGUNLY_IMAGES.themePalace,
      SHAGUNLY_IMAGES.goalHoneymoon,
      SHAGUNLY_IMAGES.goalCulinary,
    ].filter((url): url is string => Boolean(url && url.trim()));
    const unique = Array.from(new Set(candidates));
    let padIdx = 0;
    while (unique.length < 4) {
      unique.push(candidates[padIdx % Math.max(1, candidates.length)] || SHAGUNLY_IMAGES.heroWedding);
      padIdx += 1;
    }
    return unique.slice(0, 4);
  }, [coverSrc, coupleImageUrl, demoData.gallery]);

  // Composition architecture takes canonical precedence over fallback placement hints
  const compositionHasOwnHeroStructure =
    effectiveComposition === 'gallery-first' ||
    effectiveComposition === 'timeline-celebration' ||
    effectiveComposition === 'editorial-magazine' ||
    effectiveComposition === 'royal-architectural' ||
    effectiveComposition === 'traditional-decorative' ||
    effectiveComposition === 'modular-card' ||
    effectiveComposition === 'full-width-cinematic' ||
    effectiveComposition === 'centered-invitation';

  const effectivePhotoPlacement: HeroDesignSpec['photoPlacement'] =
    effectiveComposition === 'full-width-cinematic'
      ? 'full-bleed'
      : effectiveComposition === 'gallery-first'
      ? 'above'
      : effectiveComposition === 'centered-invitation' ||
        effectiveComposition === 'royal-architectural' ||
        effectiveComposition === 'traditional-decorative' ||
        effectiveComposition === 'modular-card' ||
        effectiveComposition === 'timeline-celebration' ||
        effectiveComposition === 'editorial-magazine'
      ? 'inset'
      : !compositionHasOwnHeroStructure && resolvedConfig.heroPhotoPlacement === 'left'
      ? 'left'
      : !compositionHasOwnHeroStructure && resolvedConfig.heroPhotoPlacement === 'right'
      ? 'right'
      : !compositionHasOwnHeroStructure && resolvedConfig.heroPhotoPlacement === 'top'
      ? 'above'
      : !compositionHasOwnHeroStructure && resolvedConfig.heroPhotoPlacement === 'center'
      ? 'inset'
      : !compositionHasOwnHeroStructure && resolvedConfig.heroPhotoPlacement === 'background'
      ? 'full-bleed'
      : effectiveVariant === 'split-right' ||
        effectiveVariant === 'split-framed' ||
        effectiveVariant === 'asymmetric-locket' ||
        effectiveVariant === 'asymmetric-dual'
      ? 'right'
      : effectiveVariant === 'split-left' || effectiveVariant === 'minimal-editorial'
      ? 'left'
      : effectiveComposition === 'split-screen' ||
        effectiveComposition === 'asymmetric-content'
      ? 'right'
      : 'inset';

  const isFullBleedBackdrop =
    effectiveComposition === 'full-width-cinematic' ||
    effectivePhotoPlacement === 'full-bleed';
  const isMultiCollageComposition = effectiveComposition === 'multi-photo-collage';
  const isDarkHeroStage =
    Boolean(activeTheme.isDarkTheme) ||
    isFullBleedBackdrop ||
    designPresetSpec?.navStyle === 'dark-velvet';

  const effectivePrimaryReadable = isDarkHeroStage
    ? '#F6DFA8'
    : getRelativeContrastRatio(canvasBg, primaryColor) >= 3.2
    ? primaryColor
    : accentColor;

  const effectiveBodyColor = isDarkHeroStage ? '#FAF7F2' : textColor;
  const occasionDisplay = resolvedConfig.celebrationTitle || celebrationCategoryTag;

  const bgStyleType = resolvedConfig.backgroundConfig?.styleType;
  const bgPresetId = resolvedConfig.backgroundConfig?.presetId;
  const isSolidCanvasBackdrop = bgStyleType === 'solid';
  const shouldHideHeroPattern =
    isSolidCanvasBackdrop ||
    !bgStyleType ||
    bgPresetId === 'clean-ivory' ||
    decorIntensity === 'minimal';

  const hasCustomBackdropActive =
    isSolidCanvasBackdrop ||
    bgStyleType === 'custom_image' ||
    bgStyleType === 'gradient' ||
    bgStyleType === 'pattern' ||
    bgStyleType === 'texture' ||
    (bgPresetId && bgPresetId !== 'clean-ivory');

  const stageBackground = isLayerHidden('layer:background')
    ? 'transparent'
    : isFullBleedBackdrop
    ? '#160E10'
    : isDarkHeroStage && !activeTheme.isDarkTheme
    ? `linear-gradient(155deg, #16101C 0%, ${primaryColor}E6 55%, #120D14 100%)`
    : hasCustomBackdropActive
    ? 'transparent'
    : activeTheme.heroBannerGradient ||
      `linear-gradient(180deg, ${canvasBg} 0%, ${activeTheme.surfaceBg} 100%)`;

  const isSplitHorizontal =
    !isCompactMobile &&
    (effectivePhotoPlacement === 'left' ||
      effectivePhotoPlacement === 'right' ||
      isMultiCollageComposition);

  const heroHeadingSizeClass = isCompactMobile
    ? isCompactFont
      ? 'text-2xl'
      : 'text-[26px]'
    : isCompactFont
    ? 'text-2xl sm:text-3xl md:text-[34px]'
    : fontScale === 'balanced'
    ? isSplitHorizontal
      ? 'text-2xl min-[375px]:text-3xl sm:text-4xl'
      : 'text-2xl min-[375px]:text-3xl sm:text-4xl md:text-5xl'
    : isSplitHorizontal
    ? 'text-3xl min-[375px]:text-4xl sm:text-5xl'
    : 'text-3xl min-[375px]:text-4xl sm:text-5xl md:text-6xl';

  const renderTopBorderFlourish = () => {
    if (decorIntensity === 'minimal') return null;
    if (spec.architecture === 'festive-toran-card' || spec.architecture === 'marigold-archway-frame') {
      return (
        <div className="flex justify-center pt-1 pb-2 pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 420 26" className="w-72 sm:w-96 max-w-full h-6" fill="none">
            <path
              d="M10 4Q52 24 94 4Q136 24 178 4Q220 24 262 4Q304 24 346 4Q388 24 410 4"
              stroke={accentColor}
              strokeWidth="1.6"
            />
            {[52, 136, 220, 304, 388].map((cx) => (
              <circle key={cx} cx={cx} cy="15" r="3.2" fill={primaryColor} />
            ))}
          </svg>
        </div>
      );
    }
    if (
      spec.architecture === 'shahi-darbar-throne' ||
      spec.architecture === 'mughal-jharokha-dome' ||
      spec.architecture === 'palace-courtyard-twin'
    ) {
      return (
        <div className="flex justify-center pb-2 pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 220 34" className="w-48 max-w-full h-8" fill="none">
            <path
              d="M24 30C42 30 56 14 110 4C164 14 178 30 196 30"
              stroke={isDarkHeroStage ? '#F3D89B' : accentColor}
              strokeWidth="1.4"
            />
            <circle cx="110" cy="5" r="3" fill={isDarkHeroStage ? '#F3D89B' : primaryColor} />
          </svg>
        </div>
      );
    }
    if (spec.architecture === 'art-deco-marquee') {
      return (
        <div className="flex justify-center pb-2 pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 280 20" className="w-60 max-w-full h-5" fill="none">
            <path d="M16 18H96L114 6H166L184 18H264" stroke={accentColor} strokeWidth="1.4" />
            <circle cx="140" cy="12" r="2.6" fill={primaryColor} />
          </svg>
        </div>
      );
    }
    if (spec.architecture === 'silk-zari-tapestry') {
      return (
        <div
          aria-hidden="true"
          className="w-full h-2 rounded-full mb-3 opacity-80"
          style={{
            background: `repeating-linear-gradient(90deg, ${primaryColor}, ${primaryColor} 14px, ${accentColor} 14px, ${accentColor} 28px)`,
          }}
        />
      );
    }
    return null;
  };

  const renderTextLockup = (align: 'center' | 'left') => (
    <header
      className={`${isCompactFont ? 'space-y-2.5 sm:space-y-3' : 'space-y-3 sm:space-y-4'} min-w-0 max-w-full ${
        align === 'left' ? 'text-left' : 'text-center'
      }`}
      style={{ color: effectiveBodyColor }}
    >
      {spec.monogramPlacement === 'top-center' || spec.monogramPlacement === 'top-left' ? (
        <div className={`flex ${align === 'left' ? 'justify-start' : 'justify-center'} items-center gap-3`}>
          {identityConfig.headerMode !== 'none' && !isLayerHidden('layer:monogram') && (
            <div
              data-layout-element="layer:monogram"
              className="inline-block"
              style={getSavedElementStyle('layer:monogram')}
            >
              <div data-creative-element="layer:monogram" className="rounded-full">
                <HeroMonogramBadge
                  initials={monogramInitials}
                  accentColor={accentColor}
                  primaryColor={primaryColor}
                  darkSurface={isDarkHeroStage}
                />
              </div>
            </div>
          )}
          {renderOrnamentMotif && decorIntensity !== 'minimal' && !isLayerHidden('layer:decorative_elements') && (
            <div className="inline-flex">{renderOrnamentMotif()}</div>
          )}
        </div>
      ) : (
        renderOrnamentMotif &&
        decorIntensity !== 'minimal' &&
        !isLayerHidden('layer:decorative_elements') && (
          <div className={`flex ${align === 'left' ? 'justify-start' : 'justify-center'}`}>
            {renderOrnamentMotif()}
          </div>
        )
      )}

      <div
        data-layout-element="text:celebrationTitle"
        style={getSavedElementStyle('text:celebrationTitle')}
      >
        <div
          data-creative-element="text:celebrationTitle"
          className={`${align === 'left' ? 'flex justify-start' : 'flex justify-center'} ${titleStyleProps.className}`}
          style={titleStyleProps.style}
        >
          <OccasionKicker
            treatment={spec.occasionTreatment}
            label={occasionDisplay}
            accentColor={accentColor}
            darkSurface={isDarkHeroStage}
          />
        </div>
      </div>

      <div
        data-layout-element="text:coupleNames"
        style={getSavedElementStyle('text:coupleNames')}
      >
        <h1
          data-creative-element="text:coupleNames"
          onClick={(e) => {
            if (isStudioPreview && !isThumbnailPreview) {
              e.stopPropagation();
              onStudioSectionSelect?.('hero');
            }
          }}
          className={`${coupleNamesStyleProps.className || headingFontClass} ${heroHeadingSizeClass} font-bold tracking-tight break-words [overflow-wrap:anywhere] ${
            isCompactFont ? 'leading-[1.14]' : 'leading-[1.07]'
          }`}
          style={{
            color: isDarkHeroStage ? '#FFFFFF' : textColor,
            ...coupleNamesStyleProps.style,
          }}
        >
          {demoData.coupleNames}
        </h1>
      </div>

      {resolvedConfig.heroTagline && (
        <div
          data-layout-element="text:heroTagline"
          style={getSavedElementStyle('text:heroTagline')}
        >
          <p
            data-creative-element="text:heroTagline"
            className={`${heroTaglineStyleProps.className || 'font-serif-luxury italic'} ${
              isCompactFont ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            } opacity-90 break-words`}
            style={{ color: effectivePrimaryReadable, ...heroTaglineStyleProps.style }}
          >
            {resolvedConfig.heroTagline}
          </p>
        </div>
      )}

      {!isLayerHidden('layer:decorative_elements') && (
        <div
          data-layout-element="layer:decorative_elements"
          style={getSavedElementStyle('layer:decorative_elements')}
        >
          <div data-creative-element="layer:decorative_elements">
            <HeroDecorativeDivider
              dividerId={dividerSpec.id}
              primaryColor={primaryColor}
              accentColor={accentColor}
              darkSurface={isDarkHeroStage}
              animated={animatedDivider}
              compact={isCompactFont || isCompactMobile}
              className={align === 'left' ? '!justify-start' : ''}
            />
          </div>
        </div>
      )}

      {!isLayerHidden('text:weddingDate') && (
        <div
          data-layout-element="text:weddingDate"
          style={getSavedElementStyle('text:weddingDate')}
        >
          <div
            data-creative-element="text:weddingDate"
            className={`text-xs sm:text-sm font-semibold tracking-wide flex flex-wrap items-center ${
              align === 'left' ? 'justify-start' : 'justify-center'
            } gap-x-2.5 gap-y-1 ${weddingDateStyleProps.className}`}
            style={{ color: effectivePrimaryReadable, ...weddingDateStyleProps.style }}
          >
            <span className="tabular-nums">{demoData.weddingDate}</span>
            {resolvedConfig.celebrationTime && (
              <>
                <span aria-hidden="true">·</span>
                <span>{resolvedConfig.celebrationTime}</span>
              </>
            )}
            {!hideVenue && demoData.city && (
              <>
                <span aria-hidden="true">·</span>
                <span>{demoData.city}</span>
              </>
            )}
          </div>
        </div>
      )}

      {demoData.hashtag && (
        <div
          className="text-xs font-semibold tracking-widest uppercase opacity-80 break-words [overflow-wrap:anywhere]"
          style={{ color: effectivePrimaryReadable }}
        >
          {demoData.hashtag}
        </div>
      )}

      {demoData.welcomeNote && (
        <div
          data-layout-element="text:welcomeNote"
          style={getSavedElementStyle('text:welcomeNote')}
        >
          <p
            data-creative-element="text:welcomeNote"
            className={`${isCompactFont ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'} opacity-90 leading-relaxed pt-0.5 break-words ${
              align === 'left' ? 'max-w-xl' : 'max-w-2xl mx-auto'
            } ${welcomeNoteStyleProps.className}`}
            style={welcomeNoteStyleProps.style}
          >
            {demoData.welcomeNote}
          </p>
        </div>
      )}

      {showHeroCtas && (onOpenRsvp || onOpenSchedule || isThumbnailPreview) && (
        <div
          data-hero-cta-group="true"
          className={`flex flex-wrap items-center gap-2.5 pt-1 ${
            align === 'left' ? 'justify-start' : 'justify-center'
          }`}
        >
          <button
            type="button"
            data-hero-cta="rsvp"
            onClick={() => {
              if (!isThumbnailPreview) onOpenRsvp?.();
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs ${btnRadiusClass}`}
            style={{
              backgroundColor: isDarkHeroStage ? '#F6DFA8' : primaryColor,
              color: isDarkHeroStage ? '#171214' : primaryBtnText,
            }}
          >
            <span>
              {guestLang === 'hi' ? 'आरएसवीपी' : 'RSVP'}
            </span>
          </button>
          <button
            type="button"
            data-hero-cta="schedule"
            onClick={() => {
              if (!isThumbnailPreview) onOpenSchedule?.();
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold border transition-opacity hover:opacity-85 cursor-pointer inline-flex items-center gap-1.5 ${btnRadiusClass}`}
            style={{
              borderColor: isDarkHeroStage ? 'rgba(243,216,155,0.55)' : borderColor,
              backgroundColor: isDarkHeroStage ? 'rgba(20,14,18,0.5)' : activeTheme.surfaceBg || '#FFFFFF',
              color: isDarkHeroStage ? '#FAF7F2' : textColor,
            }}
          >
            <span>{guestLang === 'hi' ? 'कार्यक्रम' : 'Schedule'}</span>
          </button>
        </div>
      )}
    </header>
  );

  const renderPhotoNode = () => {
    if (isLayerHidden('photo:heroImage')) return null;
    const photoWrapperStyle: React.CSSProperties = {};
    if (heroPhotoOverride?.opacityPct !== undefined) {
      photoWrapperStyle.opacity = Math.max(0.1, Math.min(1, heroPhotoOverride.opacityPct / 100));
    }
    if (typeof heroPhotoOverride?.widthPct === 'number' && heroPhotoOverride.widthPct >= 25 && heroPhotoOverride.widthPct <= 100) {
      photoWrapperStyle.width = `${heroPhotoOverride.widthPct}%`;
      if (heroPhotoOverride.alignment === 'left') {
        photoWrapperStyle.marginRight = 'auto';
      } else if (heroPhotoOverride.alignment === 'right') {
        photoWrapperStyle.marginLeft = 'auto';
      } else {
        photoWrapperStyle.marginLeft = 'auto';
        photoWrapperStyle.marginRight = 'auto';
      }
    }
    if (typeof heroPhotoOverride?.rotationDeg === 'number' && heroPhotoOverride.rotationDeg !== 0) {
      photoWrapperStyle.transform = `rotate(${heroPhotoOverride.rotationDeg}deg)`;
    }
    if (typeof heroPhotoOverride?.paddingPx === 'number' && heroPhotoOverride.paddingPx > 0) {
      photoWrapperStyle.padding = `${heroPhotoOverride.paddingPx}px`;
    }
    if (typeof heroPhotoOverride?.marginPx === 'number' && heroPhotoOverride.marginPx > 0) {
      photoWrapperStyle.marginTop = `${heroPhotoOverride.marginPx}px`;
      photoWrapperStyle.marginBottom = `${heroPhotoOverride.marginPx}px`;
    }
    if (typeof heroPhotoOverride?.animationDurationMs === 'number' && heroPhotoOverride.animationDurationMs > 0) {
      photoWrapperStyle.transitionDuration = `${heroPhotoOverride.animationDurationMs}ms`;
      photoWrapperStyle.animationDuration = `${heroPhotoOverride.animationDurationMs}ms`;
    }
    if (typeof heroPhotoOverride?.animationDelayMs === 'number' && heroPhotoOverride.animationDelayMs >= 0) {
      photoWrapperStyle.animationDelay = `${heroPhotoOverride.animationDelayMs}ms`;
    }

    const hasCustomHeroWidth = Boolean(
      creativeConfig?.elementLayouts?.['photo:heroImage']?.widthPct
    );
    const widthClass = hasCustomHeroWidth
      ? ''
      : resolvedConfig.heroImageWidthMode === 'compact'
      ? 'max-w-md mx-auto'
      : resolvedConfig.heroImageWidthMode === 'full'
      ? 'w-full'
      : resolvedConfig.heroImageWidthMode === 'wide'
      ? 'max-w-3xl mx-auto'
      : '';

    const effectivePhotoAspectRatio =
      heroPhotoOverride?.aspectRatio && heroPhotoOverride.aspectRatio !== 'auto'
        ? heroPhotoOverride.aspectRatio
        : resolvedConfig.heroPhotoAspectRatio ||
          designPresetSpec?.heroPhotoAspectRatio ||
          heroTransform?.aspectRatio ||
          (frameSpec.id === 'full-width-cinematic' ? '16:9' : '4:3');

    const normalizedHeroTransform = heroTransform
      ? {
          ...heroTransform,
          aspectRatio: effectivePhotoAspectRatio,
          focalPoint: heroPhotoOverride?.focalPoint || heroTransform.focalPoint || 'center',
          zoomPct: heroPhotoOverride?.zoomPct ?? heroTransform.zoomPct ?? 100,
          overlayOpacityPct: heroTransform.overlayOpacityPct ?? 30,
        }
      : {
          aspectRatio: effectivePhotoAspectRatio,
          focalPoint: heroPhotoOverride?.focalPoint || ('center' as const),
          zoomPct: heroPhotoOverride?.zoomPct ?? 100,
          overlayOpacityPct: 30,
        };

    return (
      <div
        data-layout-element="photo:heroImage"
        className={widthClass}
        style={getSavedElementStyle('photo:heroImage')}
      >
        <div
          data-creative-element="photo:heroImage"
          className="rounded-2xl"
          style={photoWrapperStyle}
        >
          {isMultiCollageComposition ? (
            <div className="grid grid-cols-12 gap-2.5 items-stretch">
              <div className="col-span-7">
                <HeroFramedPhoto
                  frameId={frameSpec.id}
                  src={galleryHeroPhotos[0]}
                  alt={`${demoData.coupleNames} celebration highlight`}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  secondaryAccentColor={secondaryAccentColor}
                  heroTransform={normalizedHeroTransform}
                  customBorderRadiusPx={heroPhotoOverride?.borderRadiusPx}
                  customHeightPx={heroPhotoOverride?.heightPx}
                  interactive={Boolean(isStudioPreview && !isThumbnailPreview && onStudioSectionSelect)}
                  onClick={() => {
                    if (isStudioPreview && !isThumbnailPreview) onStudioSectionSelect?.('hero');
                  }}
                  compact={isCompactMobile}
                />
              </div>
              <div className="col-span-5 grid grid-rows-2 gap-2.5">
                {galleryHeroPhotos.slice(1, 3).map((photoUrl, idx) => (
                  <div
                    key={`collage-${idx}`}
                    className="rounded-xl overflow-hidden border shadow-xs"
                    style={{ borderColor: accentColor }}
                  >
                    <OptimizedPicture
                      src={photoUrl}
                      alt={`${demoData.coupleNames} gallery portrait ${idx + 2}`}
                      className="w-full h-full object-cover aspect-[4/3]"
                      loading="eager"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <HeroFramedPhoto
              frameId={frameSpec.id}
              src={coverSrc}
              alt={`${demoData.coupleNames} celebration cover`}
              primaryColor={primaryColor}
              accentColor={accentColor}
              secondaryAccentColor={secondaryAccentColor}
              heroTransform={normalizedHeroTransform}
              customBorderRadiusPx={heroPhotoOverride?.borderRadiusPx}
              customHeightPx={heroPhotoOverride?.heightPx}
              interactive={Boolean(isStudioPreview && !isThumbnailPreview && onStudioSectionSelect)}
              onClick={() => {
                if (isStudioPreview && !isThumbnailPreview) onStudioSectionSelect?.('hero');
              }}
              compact={isCompactMobile}
            />
          )}
        </div>
      </div>
    );
  };

  // Helper to assemble timeline celebration milestone cards neutrally for any celebration category
  const timelineMilestones = useMemo(() => {
    const events = demoData.events || [];
    if (events.length >= 3) {
      return events.slice(0, 3).map((ev, idx) => ({
        title: ev.title,
        subtitle: ev.time || ev.date || `Chapter ${idx + 1}`,
        venue: ev.venue || demoData.city,
      }));
    }
    const base = [
      { title: 'Opening Gathering', subtitle: demoData.weddingDate, venue: demoData.city },
      { title: occasionDisplay || 'Main Celebration', subtitle: resolvedConfig.celebrationTime || 'Evening', venue: demoData.city },
      { title: 'Feast & Blessings', subtitle: 'Together in Joy', venue: demoData.city },
    ];
    if (events.length > 0) {
      events.forEach((ev, idx) => {
        if (base[idx]) {
          base[idx] = {
            title: ev.title,
            subtitle: ev.time || ev.date || base[idx].subtitle,
            venue: ev.venue || demoData.city,
          };
        }
      });
    }
    return base;
  }, [demoData.events, demoData.weddingDate, demoData.city, occasionDisplay, resolvedConfig.celebrationTime]);

  const galleryFrameRadiusClass =
    frameSpec.id === 'royal-arch' || frameSpec.id === 'lotus-arch' || frameSpec.id === 'palace-jharokha'
      ? 'rounded-t-[90px] rounded-b-xl'
      : frameSpec.id === 'oval-portrait'
      ? 'rounded-full'
      : frameSpec.id === 'art-deco-frame'
      ? 'rounded-md'
      : 'rounded-2xl';

  return (
    <section
      aria-label="Celebration Introduction"
      data-layout-block="block-a-introduction"
      data-hero-renderer={spec.id}
      data-hero-frame={frameSpec.id}
      data-hero-divider={dividerSpec.id}
      data-photo-placement={effectivePhotoPlacement}
      data-hero-architecture={spec.architecture}
      data-composition={effectiveComposition || 'centered-invitation'}
      data-composition-variant={effectiveVariant || ''}
      data-design-preset={resolvedConfig.designPresetId || ''}
      data-creative-element="section:welcome"
      className={`relative overflow-hidden border-b ${animationEntranceClass} ${heroSectionStyleProps.className}`}
      style={{
        borderColor,
        background: heroSectionStyleProps.style.backgroundColor || stageBackground,
        ...heroSectionStyleProps.style,
      }}
    >
      {/* Full-bleed photographic canvas with calibrated protective dark scrim */}
      {isFullBleedBackdrop && coverSrc && (
        <div className="absolute inset-0 pointer-events-none">
          <OptimizedPicture
            src={coverSrc}
            alt={`${demoData.coupleNames} background`}
            className="w-full h-full object-cover"
            style={{
              objectPosition: getImageObjectPositionCss(heroTransform?.focalPoint),
              transform: `scale(${(heroTransform?.zoomPct ?? 100) / 100})`,
            }}
            loading="eager"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(16,10,12,${Math.max(
                0.35,
                ((heroTransform?.overlayOpacityPct ?? 36) / 100) * 1.15
              )}) 0%, rgba(16,10,12,0.72) 55%, rgba(16,10,12,0.88) 100%)`,
            }}
          />
        </div>
      )}

      {!isFullBleedBackdrop &&
        !isThumbnailPreview &&
        !isSolidCanvasBackdrop &&
        decorIntensity !== 'minimal' &&
        effectiveAnimationsEnabled && (
          <LiquidAmbientCanvas
            primaryColor={primaryColor}
            accentColor={accentColor}
            secondaryColor={secondaryAccentColor}
            darkSurface={isDarkHeroStage}
            intensity="editorial"
          />
        )}

      {!shouldHideHeroPattern && (
        <HeroBackgroundPattern
          patternId={spec.backgroundPattern}
          primaryColor={primaryColor}
          accentColor={accentColor}
          darkSurface={isDarkHeroStage}
          decorIntensity={decorIntensity}
        />
      )}

      {/* Royal Architectural Frame or Grand Double Framing Border */}
      {(spec.minTierOrder >= 5 ||
        decorIntensity === 'grand' ||
        effectiveComposition === 'royal-architectural') && (
        <div
          aria-hidden="true"
          className={`absolute inset-3 sm:inset-4 pointer-events-none opacity-55 border ${
            effectiveComposition === 'royal-architectural'
              ? 'rounded-t-[120px] rounded-b-2xl border-2'
              : 'rounded-2xl'
          }`}
          style={{ borderColor: isDarkHeroStage ? '#F3D89B' : accentColor }}
        />
      )}

      <div
        className={`relative z-10 ${
          isSplitHorizontal || effectiveComposition === 'editorial-magazine'
            ? 'max-w-5xl'
            : 'max-w-4xl'
        } mx-auto px-4 sm:px-6 ${
          isCompactMobile
            ? 'pt-6 pb-7 space-y-5'
            : isCompactFont
            ? 'pt-7 sm:pt-9 pb-7 sm:pb-8 space-y-5'
            : 'pt-8 sm:pt-12 pb-8 sm:pb-10 space-y-6 sm:space-y-8'
        }`}
      >
        {renderTopBorderFlourish()}

        {isFullBleedBackdrop ? (
          <div className="py-6 sm:py-10 space-y-6">
            {renderTextLockup(spec.textAlignment === 'left' ? 'left' : 'center')}
          </div>
        ) : effectiveComposition === 'gallery-first' ? (
          /* GALLERY-FIRST CANONICAL COMPOSITION: Horizontal 4-Photo Gallery Showcase Above Celebration Header */
          <div
            className="space-y-6"
            data-gallery-first-hero="true"
            data-gallery-variant={effectiveVariant || 'gallery-4-strip'}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor }}>
              <div className="min-w-0 max-w-full">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.22em] block break-words"
                  style={{ color: effectivePrimaryReadable }}
                >
                  {occasionDisplay}
                </span>
                <h1
                  data-creative-element="text:coupleNames"
                  className={`${coupleNamesStyleProps.className || headingFontClass} ${
                    isCompactMobile
                      ? 'text-2xl'
                      : isCompactFont
                      ? 'text-2xl sm:text-3xl'
                      : 'text-2xl min-[375px]:text-3xl sm:text-5xl'
                  } font-bold tracking-tight leading-tight break-words [overflow-wrap:anywhere]`}
                  style={{
                    color: isDarkHeroStage ? '#FFFFFF' : textColor,
                    ...coupleNamesStyleProps.style,
                  }}
                >
                  {demoData.coupleNames}
                </h1>
              </div>
              <div className="text-xs font-semibold tabular-nums" style={{ color: effectivePrimaryReadable }}>
                {demoData.weddingDate}
                {!hideVenue && demoData.city ? ` · ${demoData.city}` : ''}
              </div>
            </div>

            {effectiveVariant === 'gallery-staggered' ? (
              <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-3 sm:gap-4 items-stretch`}>
                <div
                  className={`${isCompactMobile ? '' : 'md:col-span-6'} border-2 overflow-hidden shadow-sm aspect-[4/3] ${galleryFrameRadiusClass}`}
                  style={{ borderColor: accentColor }}
                >
                  <OptimizedPicture
                    src={galleryHeroPhotos[0]}
                    alt={`${demoData.coupleNames} featured portrait`}
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                </div>
                <div className={`${isCompactMobile ? '' : 'md:col-span-6'} grid grid-cols-3 gap-2.5 sm:gap-3 items-stretch`}>
                  {galleryHeroPhotos.slice(1, 4).map((photoUrl, idx) => (
                    <div
                      key={`gal-stag-${idx}`}
                      className={`border overflow-hidden aspect-[3/4] ${galleryFrameRadiusClass} ${
                        idx === 1 ? 'sm:-translate-y-2' : 'sm:translate-y-1'
                      }`}
                      style={{ borderColor: accentColor }}
                    >
                      <OptimizedPicture
                        src={photoUrl}
                        alt={`${demoData.coupleNames} memory ${idx + 2}`}
                        className="w-full h-full object-cover"
                        loading="eager"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : effectiveVariant === 'gallery-mosaic' ? (
              <div className={`grid ${isThumbnailPreview ? 'grid-cols-4' : isCompactMobile ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'} gap-2 sm:gap-3 items-end`}>
                {galleryHeroPhotos.map((photoUrl, idx) => (
                  <div
                    key={`gal-mos-${idx}`}
                    className={`border-2 overflow-hidden shadow-xs ${galleryFrameRadiusClass} ${
                      idx % 2 === 0 ? 'aspect-[3/4]' : 'aspect-square sm:mb-2'
                    }`}
                    style={{ borderColor: accentColor }}
                  >
                    <OptimizedPicture
                      src={photoUrl}
                      alt={`${demoData.coupleNames} gallery frame ${idx + 1}`}
                      className="w-full h-full object-cover"
                      loading="eager"
                    />
                  </div>
                ))}
              </div>
            ) : (
              /* gallery-4-strip (Emerald Gallery signature 4 horizontally arranged photographs; 2x2 on mobile for full readability) */
              <div className={`grid ${isThumbnailPreview ? 'grid-cols-4' : isCompactMobile ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'} gap-2 sm:gap-3`}>
                {galleryHeroPhotos.map((photoUrl, idx) => (
                  <div
                    key={`gal-strip-${idx}`}
                    data-gallery-strip-item={idx + 1}
                    onClick={() => isStudioPreview && onStudioSectionSelect?.('hero')}
                    className={`border-2 overflow-hidden shadow-sm aspect-[3/4] ${galleryFrameRadiusClass} ${
                      isStudioPreview ? 'cursor-pointer' : ''
                    }`}
                    style={{
                      borderColor: idx % 2 === 0 ? accentColor : primaryColor,
                      backgroundColor: activeTheme.surfaceBg,
                    }}
                  >
                    <OptimizedPicture
                      src={photoUrl}
                      alt={`${demoData.coupleNames} photograph ${idx + 1}`}
                      className="w-full h-full object-cover"
                      loading="eager"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="text-center space-y-2.5 max-w-2xl mx-auto pt-1">
              {resolvedConfig.heroTagline && (
                <p
                  className="font-serif-luxury italic text-base sm:text-lg break-words"
                  style={{ color: effectivePrimaryReadable }}
                >
                  {resolvedConfig.heroTagline}
                </p>
              )}
              {demoData.welcomeNote && (
                <p className="text-sm sm:text-base opacity-90 leading-relaxed break-words">
                  {demoData.welcomeNote}
                </p>
              )}
              {!isLayerHidden('layer:decorative_elements') && (
                <HeroDecorativeDivider
                  dividerId={dividerSpec.id}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  darkSurface={isDarkHeroStage}
                  animated={animatedDivider}
                />
              )}
            </div>
          </div>
        ) : effectiveComposition === 'timeline-celebration' ? (
          /* TIMELINE CELEBRATION COMPOSITION: Portrait + Story & 3-Milestone Horizontal Sequence */
          <div className="space-y-6" data-timeline-hero="true">
            <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-6 items-center`}>
              <div className={isCompactMobile ? '' : 'md:col-span-7'}>{renderTextLockup(isCompactMobile ? 'center' : 'left')}</div>
              <div className={isCompactMobile ? '' : 'md:col-span-5'}>{renderPhotoNode()}</div>
            </div>
            <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'} gap-3`}>
              {timelineMilestones.map((step, idx) => (
                <div
                  key={`${step.title}-${idx}`}
                  className="rounded-2xl border p-3.5 text-left space-y-1 shadow-2xs"
                  style={{
                    borderColor: idx === 1 ? accentColor : borderColor,
                    backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.55)' : activeTheme.surfaceBg,
                    color: effectiveBodyColor,
                  }}
                >
                  <div
                    className="text-[10px] font-bold uppercase tracking-widest tabular-nums"
                    style={{ color: effectivePrimaryReadable }}
                  >
                    0{idx + 1} · {step.subtitle}
                  </div>
                  <div className={`${headingFontClass} text-base font-bold truncate`}>
                    {step.title}
                  </div>
                  <div className="text-xs opacity-75 truncate">{step.venue}</div>
                </div>
              ))}
            </div>
          </div>
        ) : effectiveComposition === 'editorial-magazine' ? (
          /* EDITORIAL MAGAZINE COMPOSITION: Broadsheet Masthead Bar + Spread Card & Portrait */
          <div className="space-y-5" data-editorial-hero="true">
            <div
              className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b"
              style={{ borderColor: isDarkHeroStage ? 'rgba(243,216,155,0.4)' : borderColor }}
            >
              <span
                className="text-[11px] font-bold uppercase tracking-[0.26em] break-words"
                style={{ color: effectivePrimaryReadable }}
              >
                {occasionDisplay} · {demoData.weddingDate}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-75 break-words">
                {!hideVenue && demoData.city ? demoData.city : demoData.hashtag}
              </span>
            </div>
            <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-6 items-stretch`}>
              {effectiveVariant === 'editorial-spread' ? (
                <>
                  <div className={isCompactMobile ? '' : 'md:col-span-6'}>{renderPhotoNode()}</div>
                  <div
                    className={`${isCompactMobile ? '' : 'md:col-span-6'} rounded-2xl border p-5 sm:p-7 flex flex-col justify-center`}
                    style={{
                      borderColor,
                      backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.52)' : activeTheme.surfaceBg,
                    }}
                  >
                    {renderTextLockup(isCompactMobile ? 'center' : 'left')}
                  </div>
                </>
              ) : effectiveVariant === 'editorial-collage' ? (
                <>
                  <div
                    className={`${isCompactMobile ? '' : 'md:col-span-5'} rounded-2xl border p-5 flex flex-col justify-center`}
                    style={{
                      borderColor,
                      backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.52)' : activeTheme.surfaceBg,
                    }}
                  >
                    {renderTextLockup(isCompactMobile ? 'center' : 'left')}
                  </div>
                  <div className={`${isCompactMobile ? '' : 'md:col-span-7'} grid grid-cols-12 gap-2.5`}>
                    <div
                      className="col-span-7 border overflow-hidden rounded-2xl aspect-[4/5]"
                      style={{ borderColor: accentColor }}
                    >
                      <OptimizedPicture
                        src={galleryHeroPhotos[0]}
                        alt={demoData.coupleNames}
                        className="w-full h-full object-cover"
                        loading="eager"
                      />
                    </div>
                    <div className="col-span-5 grid grid-rows-2 gap-2.5">
                      {galleryHeroPhotos.slice(1, 3).map((src, idx) => (
                        <div
                          key={`ed-col-${idx}`}
                          className="border overflow-hidden rounded-xl"
                          style={{ borderColor: accentColor }}
                        >
                          <OptimizedPicture
                            src={src}
                            alt={`${demoData.coupleNames} editorial ${idx + 2}`}
                            className="w-full h-full object-cover"
                            loading="eager"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={`${isCompactMobile ? '' : 'md:col-span-7'} rounded-2xl border p-5 sm:p-7 flex flex-col justify-center`}
                    style={{
                      borderColor,
                      backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.52)' : activeTheme.surfaceBg,
                    }}
                  >
                    {renderTextLockup(isCompactMobile ? 'center' : 'left')}
                  </div>
                  <div className={`${isCompactMobile ? '' : 'md:col-span-5'} flex flex-col justify-center`}>{renderPhotoNode()}</div>
                </>
              )}
            </div>
          </div>
        ) : effectiveComposition === 'royal-architectural' && effectiveVariant === 'palace-windows' ? (
          /* ROYAL ARCHITECTURAL: 3 Palace Arch Windows Triptych + Royal Crest Lockup */
          <div className="space-y-6" data-royal-palace-windows="true">
            <div className="grid grid-cols-3 gap-2 sm:gap-4 max-w-3xl mx-auto items-end">
              {galleryHeroPhotos.slice(0, 3).map((photoUrl, idx) => (
                <div
                  key={`arch-win-${idx}`}
                  className={`border-2 overflow-hidden rounded-t-[120px] rounded-b-lg shadow-md ${
                    idx === 1 ? 'aspect-[3/4] -translate-y-1.5' : 'aspect-[4/5]'
                  }`}
                  style={{ borderColor: isDarkHeroStage ? '#F3D89B' : accentColor }}
                >
                  <OptimizedPicture
                    src={photoUrl}
                    alt={`${demoData.coupleNames} palace window ${idx + 1}`}
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                </div>
              ))}
            </div>
            {renderTextLockup('center')}
          </div>
        ) : effectiveComposition === 'asymmetric-content' && effectiveVariant === 'centered-postcard' ? (
          /* VINTAGE POSTCARD: Horizontal Stamped Postcard Platter */
          <div
            data-postcard-hero="true"
            className="rounded-2xl border-2 p-5 sm:p-8 shadow-md relative"
            style={{
              borderColor: accentColor,
              backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.58)' : activeTheme.surfaceBg,
            }}
          >
            <div
              className="hidden sm:flex absolute top-4 right-4 w-12 h-14 border border-dashed rounded-md flex-col items-center justify-center text-[9px] font-bold uppercase tracking-wider opacity-75"
              style={{ borderColor: accentColor, color: effectivePrimaryReadable }}
              aria-hidden="true"
            >
              <span>{monogramInitials}</span>
              <span className="text-[7px] opacity-70">{demoData.city?.slice(0, 8)}</span>
            </div>
            <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-6 items-center`}>
              <div className={isCompactMobile ? '' : 'md:col-span-5'}>{renderPhotoNode()}</div>
              <div className={isCompactMobile ? '' : 'md:col-span-7'}>{renderTextLockup(isCompactMobile ? 'center' : 'left')}</div>
            </div>
          </div>
        ) : effectiveComposition === 'asymmetric-content' && effectiveVariant === 'asymmetric-dual' ? (
          /* ASYMMETRIC DUAL: Split Copy Beside Offset Twin Portraits */
          <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-6 items-center`}>
            <div className={isCompactMobile ? '' : 'md:col-span-6'}>{renderTextLockup(isCompactMobile ? 'center' : 'left')}</div>
            <div className={`${isCompactMobile ? '' : 'md:col-span-6'} grid grid-cols-2 gap-3`}>
              <div
                className={`border-2 overflow-hidden aspect-[3/4] translate-y-2 shadow-sm ${galleryFrameRadiusClass}`}
                style={{ borderColor: accentColor }}
              >
                <OptimizedPicture
                  src={galleryHeroPhotos[0]}
                  alt={demoData.coupleNames}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>
              <div
                className={`border-2 overflow-hidden aspect-[3/4] -translate-y-2 shadow-sm ${galleryFrameRadiusClass}`}
                style={{ borderColor: primaryColor }}
              >
                <OptimizedPicture
                  src={galleryHeroPhotos[1]}
                  alt={`${demoData.coupleNames} portrait`}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        ) : effectiveComposition === 'modular-card' ? (
          /* MODULAR CARD PLATTER: Art Deco Stepped or Festive Elevated Interactive Platter */
          <div
            data-modular-card-hero="true"
            className={`rounded-3xl p-5 sm:p-8 shadow-md ${
              effectiveVariant === 'modular-deco' ? 'border-2' : 'border'
            }`}
            style={{
              borderColor: effectiveVariant === 'modular-deco' ? accentColor : borderColor,
              backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.62)' : activeTheme.surfaceBg,
            }}
          >
            <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-6 items-center`}>
              <div className={isCompactMobile ? '' : 'md:col-span-7'}>{renderTextLockup(isCompactMobile ? 'center' : 'left')}</div>
              <div className={isCompactMobile ? '' : 'md:col-span-5'}>{renderPhotoNode()}</div>
            </div>
          </div>
        ) : effectiveComposition === 'traditional-decorative' ? (
          /* TRADITIONAL DECORATIVE: Scroll Plaque / Festive Framed Portrait & Invocation */
          <div
            data-traditional-hero="true"
            className="rounded-2xl border-2 p-5 sm:p-8 space-y-6 shadow-sm"
            style={{
              borderColor: accentColor,
              backgroundColor: isDarkHeroStage ? 'rgba(18,12,14,0.58)' : `${activeTheme.surfaceBg}EA`,
            }}
          >
            {renderTextLockup('center')}
            <div className="max-w-xl mx-auto">{renderPhotoNode()}</div>
          </div>
        ) : isSplitHorizontal ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
            {effectivePhotoPlacement === 'left' ? (
              <>
                <div className="md:col-span-5">{renderPhotoNode()}</div>
                <div className="md:col-span-7">{renderTextLockup('left')}</div>
              </>
            ) : (
              <>
                <div className="md:col-span-7">{renderTextLockup('left')}</div>
                <div className="md:col-span-5">{renderPhotoNode()}</div>
              </>
            )}
          </div>
        ) : effectivePhotoPlacement === 'above' ? (
          <div className="space-y-6">
            <div className="max-w-2xl mx-auto">{renderPhotoNode()}</div>
            {renderTextLockup('center')}
          </div>
        ) : effectiveComposition === 'minimal-typography' && effectiveVariant === 'minimal-editorial' ? (
          <div className={`grid ${isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'} gap-6 items-center py-4`}>
            <div className={isCompactMobile ? '' : 'md:col-span-8'}>{renderTextLockup(isCompactMobile ? 'center' : 'left')}</div>
            <div className={isCompactMobile ? '' : 'md:col-span-4'}>{renderPhotoNode()}</div>
          </div>
        ) : effectiveComposition === 'minimal-typography' ? (
          <div className="space-y-8 py-4">
            {renderTextLockup('center')}
            <div className="max-w-md mx-auto">{renderPhotoNode()}</div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-7">
            {renderTextLockup('center')}
            <div className={effectivePhotoPlacement === 'inset' ? 'max-w-xl mx-auto' : ''}>
              {renderPhotoNode()}
            </div>
          </div>
        )}

        {showHeroQuickTiles && (
          <div
            data-hero-quick-tiles="true"
            className={`grid gap-2.5 sm:gap-3 pt-1 ${
              isCompactMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {[
              {
                id: 'schedule',
                label: 'Schedule',
                value: `${demoData.events?.length || 0} Ceremonies`,
                Icon: Calendar,
                onClick: onOpenSchedule,
              },
              {
                id: 'countdown',
                label: 'Countdown',
                value: `${phase5Countdown?.days ?? fallbackCountdownDays}d · ${
                  phase5Countdown?.hours ?? fallbackCountdownHours
                }h`,
                Icon: Clock,
                onClick: onOpenCountdown,
              },
              {
                id: 'wishlist',
                label: 'Wishlist',
                value: `${demoData.wishlist?.filter((g) => g.isActive !== false).length || 0} Wishes`,
                Icon: Gift,
                onClick: onOpenWishlist,
              },
            ].map(({ id, label, value, Icon, onClick }) => (
              <button
                key={id}
                type="button"
                data-hero-quick-tile={id}
                onClick={() => {
                  if (!isThumbnailPreview) onClick?.();
                }}
                className="rounded-xl border px-3 py-2.5 text-left transition-colors hover:opacity-90 cursor-pointer flex items-center justify-between gap-2"
                style={{
                  borderColor: isDarkHeroStage ? 'rgba(243,216,155,0.35)' : borderColor,
                  backgroundColor: isDarkHeroStage
                    ? 'rgba(18,12,14,0.58)'
                    : activeTheme.surfaceBg || '#FFFFFF',
                  color: effectiveBodyColor,
                }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-70 truncate">
                    {label}
                  </div>
                  <div
                    className="text-xs sm:text-sm font-bold tabular-nums truncate mt-0.5"
                    style={{ color: effectivePrimaryReadable }}
                  >
                    {value}
                  </div>
                </div>
                <Icon
                  className="w-4 h-4 shrink-0"
                  style={{ color: isDarkHeroStage ? '#F6DFA8' : accentColor }}
                />
              </button>
            ))}
          </div>
        )}

        {showCountdownBlock && (
          <div
            data-layout-element="section:countdown"
            style={getSavedElementStyle('section:countdown')}
          >
            <div className="pt-1" data-countdown-style={resolvedConfig.countdownStyle || spec.countdownVariant}>
              <HeroCountdownBlock
                variant={
                  resolvedConfig.countdownStyle || spec.countdownVariant
                }
                guestLang={guestLang}
                phase5Countdown={phase5Countdown}
                fallbackDays={fallbackCountdownDays}
                fallbackHours={fallbackCountdownHours}
                accentColor={accentColor}
                primaryColor={primaryColor}
                surfaceBg={activeTheme.surfaceBg || canvasBg}
                borderColor={borderColor}
                darkSurface={isDarkHeroStage}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

// ============================================================================
// Miniature Structural Thumbnail for Hero Picker Cards (Authentic Live Preview)
// ============================================================================

export interface HeroDesignThumbnailProps {
  spec: HeroDesignSpec;
  primaryColor: string;
  accentColor: string;
  canvasBg: string;
  secondaryAccentColor?: string;
  frameOverrideId?: HeroPhotoFrameId;
  dividerOverrideId?: HeroDividerId;
  honoreeSample?: string;
  occasionSample?: string;
}

export const HeroDesignThumbnail: React.FC<HeroDesignThumbnailProps> = ({
  spec,
  primaryColor,
  accentColor,
  canvasBg,
  frameOverrideId,
  dividerOverrideId,
  honoreeSample = 'Aarav & Ananya',
  occasionSample = 'Celebration',
}) => {
  const activeFrame = frameOverrideId || spec.defaultFrameId;
  const activeDivider = dividerOverrideId || spec.defaultDividerId;
  const isDark = Boolean(spec.preferDarkContrastBackdrop) || spec.photoPlacement === 'full-bleed';
  const bgStyle = isDark
    ? `linear-gradient(145deg, #181018 0%, ${primaryColor}E0 65%, #120B12 100%)`
    : `linear-gradient(160deg, ${canvasBg} 0%, #FFFFFF 100%)`;

  const photoRadius =
    activeFrame === 'oval-portrait'
      ? 'rounded-full'
      : activeFrame === 'royal-arch' ||
        activeFrame === 'lotus-arch' ||
        activeFrame === 'palace-jharokha'
      ? 'rounded-t-full rounded-b-sm'
      : activeFrame === 'minimal-borderless'
      ? 'rounded-sm'
      : 'rounded-md';

  const photoBlock = (
    <div
      className={`relative overflow-hidden border ${photoRadius}`}
      style={{
        borderColor: isDark ? '#F3D89B' : accentColor,
        background: `linear-gradient(135deg, ${primaryColor}35, ${accentColor}45)`,
        height: spec.photoPlacement === 'left' || spec.photoPlacement === 'right' ? '44px' : '32px',
      }}
    >
      <div className="absolute inset-0 flex items-center justify-center opacity-50">
        <div
          className="w-5 h-5 rounded-full border"
          style={{ borderColor: isDark ? '#FFFFFF' : primaryColor }}
        />
      </div>
    </div>
  );

  const textBlock = (alignLeft: boolean) => (
    <div className={alignLeft ? 'text-left space-y-1' : 'text-center space-y-1'}>
      <div
        className="text-[8px] font-bold uppercase tracking-widest truncate"
        style={{ color: isDark ? '#F3D89B' : accentColor }}
      >
        {occasionSample}
      </div>
      <div
        className="font-serif-luxury text-xs font-bold leading-tight truncate"
        style={{ color: isDark ? '#FFFFFF' : '#1F1718' }}
      >
        {honoreeSample}
      </div>
      <HeroDecorativeDivider
        dividerId={activeDivider}
        primaryColor={primaryColor}
        accentColor={accentColor}
        darkSurface={isDark}
        compact
        className={alignLeft ? '!justify-start' : ''}
      />
    </div>
  );

  return (
    <div
      className="relative w-full h-32 rounded-xl overflow-hidden border p-3 flex flex-col justify-between"
      style={{
        background: bgStyle,
        borderColor: `${accentColor}66`,
      }}
      data-hero-thumbnail={spec.id}
    >
      <HeroBackgroundPattern
        patternId={spec.backgroundPattern}
        primaryColor={primaryColor}
        accentColor={accentColor}
        darkSurface={isDark}
        decorIntensity="balanced"
      />
      <div className="relative z-10 flex-1 flex flex-col justify-center">
        {spec.photoPlacement === 'full-bleed' ? (
          <div
            className="rounded-lg p-2.5 border"
            style={{
              borderColor: 'rgba(243,216,155,0.4)',
              background: 'rgba(18,10,14,0.48)',
            }}
          >
            {textBlock(spec.textAlignment === 'left')}
          </div>
        ) : spec.photoPlacement === 'left' ? (
          <div className="grid grid-cols-12 gap-2 items-center">
            <div className="col-span-4">{photoBlock}</div>
            <div className="col-span-8">{textBlock(true)}</div>
          </div>
        ) : spec.photoPlacement === 'right' ? (
          <div className="grid grid-cols-12 gap-2 items-center">
            <div className="col-span-8">{textBlock(true)}</div>
            <div className="col-span-4">{photoBlock}</div>
          </div>
        ) : spec.photoPlacement === 'above' ? (
          <div className="space-y-1.5">
            <div className="w-3/4 mx-auto">{photoBlock}</div>
            {textBlock(false)}
          </div>
        ) : (
          <div className="space-y-1.5">
            {textBlock(false)}
            <div className={spec.photoPlacement === 'inset' ? 'w-3/4 mx-auto' : 'w-full'}>
              {photoBlock}
            </div>
          </div>
        )}
      </div>

      {/* Tiny miniature countdown strip */}
      <div className="relative z-10 flex justify-center gap-1 pt-1 opacity-75">
        {['12d', '08h', '45m'].map((t) => (
          <span
            key={t}
            className="text-[8px] font-bold px-1.5 py-0.5 rounded border tabular-nums"
            style={{
              borderColor: isDark ? 'rgba(243,216,155,0.35)' : `${accentColor}55`,
              color: isDark ? '#F5F5F4' : '#3F3230',
              backgroundColor: isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.72)',
            }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
};
