import React from 'react';
import { Clock } from 'lucide-react';
import type { DemoWeddingData, TenantThemeConfig, WeddingThemeSpec } from '../data/shagunlyData';
import {
  resolveHeroDesignSpec,
  resolveHeroDividerSpec,
  resolveHeroPhotoFrameSpec,
  type HeroCountdownVariant,
  type HeroDesignSpec,
  type HeroDividerId,
  type HeroPhotoFrameId,
} from '../data/heroDesigns';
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
  resolveCreativeTextStyleProps,
  resolveCreativeSectionStyleProps,
  type CreativeSelectionDescriptor,
  type EditableTextFieldKey,
} from '../utils/creativeStudioEngine';
import {
  resolveWebsiteDesignPresetSpec,
  type WebsiteCompositionType,
} from '../data/websiteDesignPresets';
import { CanvasInteractiveElement } from './studio/CanvasInteractiveElement';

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
  isCompactPreview?: boolean;
  studioViewport?: 'desktop' | 'tablet' | 'mobile';
  onStudioSectionSelect?: (sectionId: 'hero') => void;
  renderOrnamentMotif?: () => React.ReactNode;
  isCreativeCanvas?: boolean;
  selectedCreativeElementId?: string | null;
  onSelectCreativeElement?: (selection: CreativeSelectionDescriptor) => void;
  onInlineTextUpdate?: (fieldKey: EditableTextFieldKey, value: string) => void;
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

const HeroCountdownBlock: React.FC<{
  variant: HeroCountdownVariant;
  guestLang: SupportedLanguageCode;
  phase5Countdown?: CelebrationCountdownSnapshot;
  fallbackDays: number;
  fallbackHours: number;
  accentColor: string;
  primaryColor: string;
  surfaceBg: string;
  borderColor: string;
  darkSurface: boolean;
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
  const headingLabel = tLabel(guestLang, headingKey);
  const daysLabel = tLabel(guestLang, 'countdown_days');
  const hoursLabel = tLabel(guestLang, 'countdown_hours');
  const minutesLabel = tLabel(guestLang, 'countdown_minutes');

  if (variant === 'inline-ribbon' || variant === 'editorial-strip') {
    return (
      <div
        aria-label={headingLabel}
        className={`inline-flex flex-wrap items-center justify-center gap-3 sm:gap-5 px-4 py-2.5 ${
          variant === 'editorial-strip' ? 'border-y w-full max-w-2xl mx-auto' : 'rounded-full border'
        }`}
        style={{
          borderColor: darkSurface ? 'rgba(243,216,155,0.4)' : borderColor,
          backgroundColor: darkSurface ? 'rgba(18,12,14,0.52)' : `${surfaceBg}DD`,
          color: darkSurface ? '#FFFFFF' : primaryColor,
        }}
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest opacity-80">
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

  const cardBg = darkSurface ? 'rgba(18,12,14,0.62)' : surfaceBg;
  const cardBorder = darkSurface ? 'rgba(243,216,155,0.45)' : borderColor;
  const numColor = darkSurface ? '#F6DFA8' : primaryColor;
  const labelColor = darkSurface ? '#F5F5F4' : undefined;

  return (
    <div aria-label={headingLabel} className="space-y-2.5">
      <div
        className="text-[11px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 opacity-80"
        style={{ color: labelColor }}
      >
        <Clock className="w-3.5 h-3.5" style={{ color: darkSurface ? '#F3D89B' : accentColor }} />
        <span>{headingLabel}</span>
      </div>
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-md mx-auto">
        {[
          { val: days, label: daysLabel },
          { val: hours, label: hoursLabel },
          { val: minutes, label: minutesLabel },
        ].map((item) => (
          <div
            key={item.label}
            className={`px-3 py-3 text-center border transition-transform ${
              variant === 'arch-medals' ? 'rounded-t-full rounded-b-xl' : 'rounded-2xl'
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
  isCompactPreview = false,
  studioViewport = 'desktop',
  onStudioSectionSelect,
  renderOrnamentMotif,
  isCreativeCanvas = false,
  selectedCreativeElementId = null,
  onSelectCreativeElement,
  onInlineTextUpdate,
}) => {
  const [inlineEditingField, setInlineEditingField] = React.useState<EditableTextFieldKey | null>(null);
  const creativeConfig = resolvedConfig.creativeStudio;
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
  const decorIntensity = resolvedConfig.heroDecorIntensity || 'balanced';
  const animatedDivider = Boolean(resolvedConfig.heroAnimatedDivider) && effectiveAnimationsEnabled;
  const isCompactMobile = isCompactPreview || (isStudioPreview && studioViewport === 'mobile');

  const identityConfig = normalizeWebsiteIdentityConfig(resolvedConfig.websiteIdentity);
  const monogramInitials = computeCelebrationInitials(
    demoData.partnerOne,
    demoData.partnerTwo,
    identityConfig.customInitials
  );

  // Respect explicit heroPhotoPlacement, compositionType, or Template coverLayout selection
  const effectivePhotoPlacement: HeroDesignSpec['photoPlacement'] =
    resolvedConfig.heroPhotoPlacement === 'left'
      ? 'left'
      : resolvedConfig.heroPhotoPlacement === 'right'
      ? 'right'
      : resolvedConfig.heroPhotoPlacement === 'top'
      ? 'above'
      : resolvedConfig.heroPhotoPlacement === 'background'
      ? 'full-bleed'
      : effectiveComposition === 'full-width-cinematic'
      ? 'full-bleed'
      : effectiveComposition === 'gallery-first'
      ? 'above'
      : effectiveComposition === 'split-screen' || effectiveComposition === 'editorial-magazine'
      ? 'left'
      : effectiveComposition === 'asymmetric-content'
      ? 'right'
      : coverLayout === 'editorial-split'
      ? 'left'
      : coverLayout === 'asymmetric-gallery'
      ? 'right'
      : coverLayout === 'royal-scroll'
      ? 'above'
      : coverLayout === 'cinematic-monogram' && spec.photoPlacement === 'full-bleed'
      ? 'full-bleed'
      : spec.photoPlacement;

  const isFullBleedBackdrop = effectivePhotoPlacement === 'full-bleed';
  const isMultiCollageComposition = effectiveComposition === 'multi-photo-collage';
  const isDarkHeroStage =
    Boolean(activeTheme.isDarkTheme) ||
    Boolean(spec.preferDarkContrastBackdrop) ||
    isFullBleedBackdrop;

  const effectivePrimaryReadable = isDarkHeroStage
    ? '#F6DFA8'
    : getRelativeContrastRatio(canvasBg, primaryColor) >= 3.2
    ? primaryColor
    : accentColor;

  const effectiveBodyColor = isDarkHeroStage ? '#FAF7F2' : textColor;
  const occasionDisplay = resolvedConfig.celebrationTitle || celebrationCategoryTag;

  const hasCustomBackdropActive =
    resolvedConfig.backgroundConfig?.styleType === 'custom_image' ||
    resolvedConfig.backgroundConfig?.styleType === 'gradient' ||
    resolvedConfig.backgroundConfig?.styleType === 'pattern' ||
    resolvedConfig.backgroundConfig?.styleType === 'texture' ||
    (resolvedConfig.backgroundConfig?.presetId &&
      resolvedConfig.backgroundConfig.presetId !== 'clean-ivory');

  const stageBackground = isLayerHidden('layer:background')
    ? 'transparent'
    : isFullBleedBackdrop
    ? '#160E10'
    : spec.preferDarkContrastBackdrop && !activeTheme.isDarkTheme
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

  const renderTopBorderFlourish = () => {
    if (decorIntensity === 'minimal') return null;
    if (spec.architecture === 'festive-toran-card' || spec.architecture === 'marigold-archway-frame') {
      return (
        <div className="flex justify-center pt-1 pb-2 pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 420 26" className="w-72 sm:w-96 h-6" fill="none">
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
          <svg viewBox="0 0 220 34" className="w-48 h-8" fill="none">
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
          <svg viewBox="0 0 280 20" className="w-60 h-5" fill="none">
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
      className={`space-y-3 sm:space-y-4 ${align === 'left' ? 'text-left' : 'text-center'}`}
      style={{ color: effectiveBodyColor }}
    >
      {spec.monogramPlacement === 'top-center' || spec.monogramPlacement === 'top-left' ? (
        <div className={`flex ${align === 'left' ? 'justify-start' : 'justify-center'} items-center gap-3`}>
          {identityConfig.headerMode !== 'none' && !isLayerHidden('layer:monogram') && (
            <CanvasInteractiveElement
              elementId="layer:monogram"
              creativeConfigOverride={creativeConfig}
              viewportOverride={studioViewport}
              enableResize={false}
              inlineBlock
              selection={{
                kind: 'section',
                elementId: 'layer:monogram',
                sectionId: 'welcome',
                label: 'Monogram',
              }}
            >
              <div data-creative-element="layer:monogram" className="rounded-full">
                <HeroMonogramBadge
                  initials={monogramInitials}
                  accentColor={accentColor}
                  primaryColor={primaryColor}
                  darkSurface={isDarkHeroStage}
                />
              </div>
            </CanvasInteractiveElement>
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

      <CanvasInteractiveElement
        elementId="text:celebrationTitle"
        creativeConfigOverride={creativeConfig}
        viewportOverride={studioViewport}
        selection={{
          kind: 'text',
          elementId: 'text:celebrationTitle',
          textFieldKey: 'celebrationTitle',
          sectionId: 'welcome',
          label: 'Celebration Title',
        }}
      >
        <div
          data-creative-element="text:celebrationTitle"
          onDoubleClick={(e) => {
            if (!isCreativeCanvas || !onInlineTextUpdate) return;
            e.stopPropagation();
            setInlineEditingField('celebrationTitle');
          }}
          className={`${align === 'left' ? 'flex justify-start' : 'flex justify-center'} ${titleStyleProps.className}`}
          style={titleStyleProps.style}
        >
          {isCreativeCanvas && inlineEditingField === 'celebrationTitle' ? (
            <input
              type="text"
              value={occasionDisplay}
              onChange={(e) => onInlineTextUpdate?.('celebrationTitle', e.target.value)}
              onBlur={() => setInlineEditingField(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') setInlineEditingField(null);
              }}
              autoFocus
              aria-label="Edit celebration title inline"
              className="px-3 py-1 rounded-lg border-2 border-[#782F40] bg-white/95 text-[#1C1412] text-xs font-bold uppercase tracking-wider text-center"
            />
          ) : (
            <OccasionKicker
              treatment={spec.occasionTreatment}
              label={occasionDisplay}
              accentColor={accentColor}
              darkSurface={isDarkHeroStage}
            />
          )}
        </div>
      </CanvasInteractiveElement>

      <CanvasInteractiveElement
        elementId="text:coupleNames"
        creativeConfigOverride={creativeConfig}
        viewportOverride={studioViewport}
        selection={{
          kind: 'text',
          elementId: 'text:coupleNames',
          textFieldKey: 'coupleNames',
          sectionId: 'welcome',
          label: 'Honoree / Couple Names',
        }}
      >
        {isCreativeCanvas && inlineEditingField === 'coupleNames' ? (
          <input
            type="text"
            value={demoData.coupleNames}
            onChange={(e) => onInlineTextUpdate?.('coupleNames', e.target.value)}
            onBlur={() => setInlineEditingField(null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setInlineEditingField(null);
            }}
            autoFocus
            aria-label="Edit honoree or couple names inline"
            className={`w-full px-3 py-1.5 rounded-xl border-2 border-[#782F40] bg-white/95 text-[#1C1412] ${headingFontClass} text-3xl sm:text-4xl font-bold ${
              align === 'left' ? 'text-left' : 'text-center'
            }`}
          />
        ) : (
          <h1
            data-creative-element="text:coupleNames"
            onClick={(e) => {
              if (!isCreativeCanvas && isStudioPreview) {
                e.stopPropagation();
                onStudioSectionSelect?.('hero');
              }
            }}
            onDoubleClick={(e) => {
              if (!isCreativeCanvas || !onInlineTextUpdate) return;
              e.stopPropagation();
              setInlineEditingField('coupleNames');
            }}
            className={`${coupleNamesStyleProps.className || headingFontClass} ${
              isCompactMobile
                ? 'text-3xl sm:text-4xl'
                : isSplitHorizontal
                ? 'text-4xl sm:text-5xl'
                : 'text-4xl sm:text-5xl md:text-6xl'
            } font-bold tracking-tight leading-[1.07]`}
            style={{
              color: isDarkHeroStage ? '#FFFFFF' : textColor,
              ...coupleNamesStyleProps.style,
            }}
            title={isCreativeCanvas ? 'Drag Move handle, resize corners, or double-click to edit names' : undefined}
          >
            {demoData.coupleNames}
          </h1>
        )}
      </CanvasInteractiveElement>

      {(resolvedConfig.heroTagline || isCreativeCanvas) && (
        <CanvasInteractiveElement
          elementId="text:heroTagline"
          creativeConfigOverride={creativeConfig}
          viewportOverride={studioViewport}
          selection={{
            kind: 'text',
            elementId: 'text:heroTagline',
            textFieldKey: 'heroTagline',
            sectionId: 'welcome',
            label: 'Hero Tagline',
          }}
        >
          {isCreativeCanvas && inlineEditingField === 'heroTagline' ? (
            <input
              type="text"
              value={resolvedConfig.heroTagline || ''}
              placeholder="Add a celebration tagline..."
              onChange={(e) => onInlineTextUpdate?.('heroTagline', e.target.value)}
              onBlur={() => setInlineEditingField(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') setInlineEditingField(null);
              }}
              autoFocus
              aria-label="Edit hero tagline inline"
              className="w-full max-w-xl mx-auto px-3 py-1 rounded-lg border-2 border-[#782F40] bg-white/95 text-[#1C1412] text-sm italic text-center"
            />
          ) : resolvedConfig.heroTagline ? (
            <p
              data-creative-element="text:heroTagline"
              onDoubleClick={(e) => {
                if (!isCreativeCanvas || !onInlineTextUpdate) return;
                e.stopPropagation();
                setInlineEditingField('heroTagline');
              }}
              className={`${heroTaglineStyleProps.className || 'font-serif-luxury italic'} text-base sm:text-lg opacity-90`}
              style={{ color: effectivePrimaryReadable, ...heroTaglineStyleProps.style }}
            >
              {resolvedConfig.heroTagline}
            </p>
          ) : null}
        </CanvasInteractiveElement>
      )}

      {!isLayerHidden('layer:decorative_elements') && (
        <CanvasInteractiveElement
          elementId="layer:decorative_elements"
          creativeConfigOverride={creativeConfig}
          viewportOverride={studioViewport}
          selection={{
            kind: 'section',
            elementId: 'layer:decorative_elements',
            sectionId: 'welcome',
            label: 'Decorative Elements',
          }}
        >
          <div data-creative-element="layer:decorative_elements">
            <HeroDecorativeDivider
              dividerId={dividerSpec.id}
              primaryColor={primaryColor}
              accentColor={accentColor}
              darkSurface={isDarkHeroStage}
              animated={animatedDivider}
              className={align === 'left' ? '!justify-start' : ''}
            />
          </div>
        </CanvasInteractiveElement>
      )}

      {!isLayerHidden('text:weddingDate') && (
        <CanvasInteractiveElement
          elementId="text:weddingDate"
          creativeConfigOverride={creativeConfig}
          viewportOverride={studioViewport}
          selection={{
            kind: 'text',
            elementId: 'text:weddingDate',
            textFieldKey: 'weddingDate',
            sectionId: 'welcome',
            label: 'Celebration Date',
          }}
        >
          <div
            data-creative-element="text:weddingDate"
            onDoubleClick={(e) => {
              if (!isCreativeCanvas || !onInlineTextUpdate) return;
              e.stopPropagation();
              setInlineEditingField('weddingDate');
            }}
            className={`text-xs sm:text-sm font-semibold tracking-wide flex flex-wrap items-center ${
              align === 'left' ? 'justify-start' : 'justify-center'
            } gap-x-2.5 gap-y-1 ${weddingDateStyleProps.className}`}
            style={{ color: effectivePrimaryReadable, ...weddingDateStyleProps.style }}
          >
            {isCreativeCanvas && inlineEditingField === 'weddingDate' ? (
              <input
                type="text"
                value={demoData.weddingDate}
                onChange={(e) => onInlineTextUpdate?.('weddingDate', e.target.value)}
                onBlur={() => setInlineEditingField(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') setInlineEditingField(null);
                }}
                autoFocus
                aria-label="Edit celebration date inline"
                className="px-3 py-1 rounded-lg border-2 border-[#782F40] bg-white/95 text-[#1C1412] text-xs font-bold text-center"
              />
            ) : (
              <span className="tabular-nums">{demoData.weddingDate}</span>
            )}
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
        </CanvasInteractiveElement>
      )}

      {demoData.hashtag && (
        <div
          className="text-xs font-semibold tracking-widest uppercase opacity-80"
          style={{ color: effectivePrimaryReadable }}
        >
          {demoData.hashtag}
        </div>
      )}

      {demoData.welcomeNote && (
        <CanvasInteractiveElement
          elementId="text:welcomeNote"
          creativeConfigOverride={creativeConfig}
          viewportOverride={studioViewport}
          selection={{
            kind: 'text',
            elementId: 'text:welcomeNote',
            textFieldKey: 'welcomeNote',
            sectionId: 'welcome',
            label: 'Welcome Message',
          }}
        >
          {isCreativeCanvas && inlineEditingField === 'welcomeNote' ? (
            <textarea
              rows={3}
              value={demoData.welcomeNote}
              onChange={(e) => onInlineTextUpdate?.('welcomeNote', e.target.value)}
              onBlur={() => setInlineEditingField(null)}
              autoFocus
              aria-label="Edit welcome message inline"
              className="w-full max-w-2xl mx-auto px-3 py-2 rounded-xl border-2 border-[#782F40] bg-white/95 text-[#1C1412] text-sm"
            />
          ) : (
            <p
              data-creative-element="text:welcomeNote"
              onDoubleClick={(e) => {
                if (!isCreativeCanvas || !onInlineTextUpdate) return;
                e.stopPropagation();
                setInlineEditingField('welcomeNote');
              }}
              className={`text-sm sm:text-base opacity-90 leading-relaxed pt-1 ${
                align === 'left' ? 'max-w-xl' : 'max-w-2xl mx-auto'
              } ${welcomeNoteStyleProps.className}`}
              style={welcomeNoteStyleProps.style}
              title={isCreativeCanvas ? 'Drag Move handle, resize, or double-click to edit welcome message' : undefined}
            >
              {demoData.welcomeNote}
            </p>
          )}
        </CanvasInteractiveElement>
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

    return (
      <CanvasInteractiveElement
        elementId="photo:heroImage"
        creativeConfigOverride={creativeConfig}
        viewportOverride={studioViewport}
        className={widthClass}
        selection={{
          kind: 'photo',
          elementId: 'photo:heroImage',
          photoFieldKey: 'heroImage',
          sectionId: 'welcome',
          label: 'Cover Photograph',
        }}
      >
        <div
          data-creative-element="photo:heroImage"
          className="rounded-2xl"
          style={photoWrapperStyle}
        >
          {isMultiCollageComposition && (demoData.gallery?.length ?? 0) > 0 ? (
            <div className="grid grid-cols-12 gap-2.5 items-stretch">
              <div className="col-span-7">
                <HeroFramedPhoto
                  frameId={frameSpec.id}
                  src={coverSrc}
                  alt={`${demoData.coupleNames} celebration cover`}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  secondaryAccentColor={secondaryAccentColor}
                  heroTransform={
                    heroPhotoOverride?.aspectRatio && heroPhotoOverride.aspectRatio !== 'auto'
                      ? {
                          aspectRatio: heroPhotoOverride.aspectRatio,
                          focalPoint: heroPhotoOverride.focalPoint || heroTransform?.focalPoint || 'center',
                          zoomPct: heroPhotoOverride.zoomPct ?? heroTransform?.zoomPct ?? 100,
                          overlayOpacityPct: heroTransform?.overlayOpacityPct ?? 30,
                        }
                      : heroTransform
                  }
                  customBorderRadiusPx={heroPhotoOverride?.borderRadiusPx}
                  customHeightPx={heroPhotoOverride?.heightPx}
                  interactive={Boolean((isStudioPreview && onStudioSectionSelect) || isCreativeCanvas)}
                  onClick={() => {
                    if (!isCreativeCanvas && isStudioPreview) onStudioSectionSelect?.('hero');
                  }}
                  compact={isCompactMobile}
                />
              </div>
              <div className="col-span-5 grid grid-rows-2 gap-2.5">
                {(demoData.gallery || []).slice(0, 2).map((ph) => (
                  <div
                    key={ph.id}
                    className="rounded-xl overflow-hidden border"
                    style={{ borderColor: accentColor }}
                  >
                    <OptimizedPicture
                      src={ph.url}
                      alt={ph.caption || demoData.coupleNames}
                      className="w-full h-full object-cover"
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
              heroTransform={
                heroPhotoOverride?.aspectRatio && heroPhotoOverride.aspectRatio !== 'auto'
                  ? {
                      aspectRatio: heroPhotoOverride.aspectRatio,
                      focalPoint: heroPhotoOverride.focalPoint || heroTransform?.focalPoint || 'center',
                      zoomPct: heroPhotoOverride.zoomPct ?? heroTransform?.zoomPct ?? 100,
                      overlayOpacityPct: heroTransform?.overlayOpacityPct ?? 30,
                    }
                  : heroTransform
              }
              customBorderRadiusPx={heroPhotoOverride?.borderRadiusPx}
              customHeightPx={heroPhotoOverride?.heightPx}
              interactive={Boolean((isStudioPreview && onStudioSectionSelect) || isCreativeCanvas)}
              onClick={() => {
                if (!isCreativeCanvas && isStudioPreview) onStudioSectionSelect?.('hero');
              }}
              compact={isCompactMobile}
            />
          )}
        </div>
      </CanvasInteractiveElement>
    );
  };

  return (
    <section
      aria-label="Celebration Introduction"
      data-layout-block="block-a-introduction"
      data-hero-architecture={spec.architecture}
      data-composition={effectiveComposition || 'centered-invitation'}
      data-design-preset={resolvedConfig.designPresetId || ''}
      data-creative-element="section:welcome"
      onClick={() => {
        if (isCreativeCanvas) {
          onSelectCreativeElement?.({
            kind: 'section',
            elementId: 'section:welcome',
            sectionId: 'welcome',
            label: 'Hero & Welcome Section',
          });
        }
      }}
      className={`relative overflow-hidden border-b ${animationEntranceClass} ${heroSectionStyleProps.className} ${
        isCreativeCanvas && selectedCreativeElementId === 'section:welcome'
          ? 'ring-2 ring-inset ring-[#782F40]'
          : ''
      }`}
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

      {!isFullBleedBackdrop && effectiveAnimationsEnabled && (
        <LiquidAmbientCanvas
          primaryColor={primaryColor}
          accentColor={accentColor}
          secondaryColor={secondaryAccentColor}
          darkSurface={isDarkHeroStage}
          intensity="editorial"
        />
      )}

      <HeroBackgroundPattern
        patternId={spec.backgroundPattern}
        primaryColor={primaryColor}
        accentColor={accentColor}
        darkSurface={isDarkHeroStage}
        decorIntensity={decorIntensity}
      />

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
            : 'pt-8 sm:pt-12 pb-8 sm:pb-10 space-y-6 sm:space-y-8'
        }`}
      >
        {renderTopBorderFlourish()}

        {isFullBleedBackdrop ? (
          <div className="py-6 sm:py-10 space-y-6">
            {renderTextLockup(spec.textAlignment === 'left' ? 'left' : 'center')}
          </div>
        ) : isSplitHorizontal ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
            {effectivePhotoPlacement === 'left' || effectiveComposition === 'editorial-magazine' ? (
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
        ) : effectiveComposition === 'minimal-typography' ? (
          <div className="space-y-8 py-4">
            {renderTextLockup('center')}
            <div className="max-w-md mx-auto">{renderPhotoNode()}</div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-7">
            {renderTextLockup('center')}
            <div className={effectivePhotoPlacement === 'inset' ? 'max-w-2xl mx-auto' : ''}>
              {renderPhotoNode()}
            </div>
          </div>
        )}

        {showCountdownBlock && (
          <CanvasInteractiveElement
            elementId="section:countdown"
            creativeConfigOverride={creativeConfig}
            viewportOverride={studioViewport}
            selection={{
              kind: 'section',
              elementId: 'section:countdown',
              sectionId: 'countdown',
              label: 'Celebration Countdown',
            }}
          >
            <div className="pt-1" data-countdown-style={resolvedConfig.countdownStyle || spec.countdownVariant}>
              <HeroCountdownBlock
                variant={
                  resolvedConfig.countdownStyle === 'pill-ribbon'
                    ? 'inline-ribbon'
                    : resolvedConfig.countdownStyle === 'editorial-bar'
                    ? 'editorial-strip'
                    : resolvedConfig.countdownStyle === 'arch-medals'
                    ? 'arch-medals'
                    : resolvedConfig.countdownStyle === 'classic-cards'
                    ? 'cards'
                    : spec.countdownVariant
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
          </CanvasInteractiveElement>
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
