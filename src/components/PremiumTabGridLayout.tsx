import React from 'react';
import { ArrowLeft, Clock, X } from 'lucide-react';
import type {
  DemoWeddingData,
  TenantThemeConfig,
  WebsiteSectionId,
  WebsiteSectionSetting,
  WeddingThemeSpec,
} from '../data/shagunlyData';
import type { SupportedLanguageCode } from '../utils/phase5EngagementEngine';
import type { CelebrationCountdownSnapshot } from '../utils/phase5EngagementEngine';
import { tLabel } from '../utils/phase5EngagementEngine';
import {
  WEBSITE_SECTION_CATALOG,
  getCategoryAdaptedSectionCopy,
  getPremiumTabGridTileGroups,
  getRelativeContrastRatio,
} from '../utils/websiteStudioEngine';
import { getImageObjectPositionCss } from '../services/cloudinary';
import { OptimizedPicture } from './OptimizedPicture';
import { CelebrationSectionTile } from './CelebrationSectionTile';
import { LiquidAmbientCanvas } from './LiquidBackdrop';
import { HeroDesignRenderer } from './HeroDesignRenderer';
import { CanvasInteractiveElement } from './studio/CanvasInteractiveElement';
import type {
  CreativeSelectionDescriptor,
  EditableTextFieldKey,
} from '../utils/creativeStudioEngine';

export interface PremiumTabGridLayoutProps {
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
  buttonRadiusClass: string;
  cardVariantStyle: React.CSSProperties;
  animationEntranceClass: string;
  effectiveAnimationsEnabled: boolean;
  guestLang: SupportedLanguageCode;
  phase5Countdown: CelebrationCountdownSnapshot;
  fallbackCountdownDays: number;
  fallbackCountdownHours: number;
  showCountdownBlock: boolean;
  showFooterBlock: boolean;
  modularTileSections: WebsiteSectionSetting[];
  activeTileSection: WebsiteSectionId | null;
  isStudioPreview?: boolean;
  studioViewport?: 'desktop' | 'tablet' | 'mobile';
  studioExpandedViewRef?: React.RefObject<HTMLDivElement | null>;
  showWishlistBlock?: boolean;
  onStudioSectionSelect?: (sectionId: WebsiteSectionId | 'hero') => void;
  onRegisterTileRef: (
    sectionId: WebsiteSectionId,
    node: HTMLButtonElement | null
  ) => void;
  onOpenSection: (sectionId: WebsiteSectionId) => void;
  onCloseSection: () => void;
  renderWishlistSection: () => React.ReactNode;
  renderFooterSection: () => React.ReactNode;
  renderExpandedSectionBody: (sectionId: WebsiteSectionId) => React.ReactNode;
  renderOrnamentMotif?: () => React.ReactNode;
  isCreativeCanvas?: boolean;
  selectedCreativeElementId?: string | null;
  onSelectCreativeElement?: (selection: CreativeSelectionDescriptor) => void;
  onInlineTextUpdate?: (fieldKey: EditableTextFieldKey, value: string) => void;
  renderCustomBlocksSlot?: (
    slot: 'after_hero' | 'before_wishlist' | 'after_wishlist' | 'before_footer'
  ) => React.ReactNode;
}

export const PremiumTabGridLayout: React.FC<PremiumTabGridLayoutProps> = ({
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
  buttonRadiusClass,
  cardVariantStyle,
  animationEntranceClass,
  effectiveAnimationsEnabled,
  guestLang,
  phase5Countdown,
  fallbackCountdownDays,
  fallbackCountdownHours,
  showCountdownBlock,
  showFooterBlock,
  modularTileSections,
  activeTileSection,
  isStudioPreview = false,
  studioViewport = 'desktop',
  studioExpandedViewRef,
  showWishlistBlock = true,
  onStudioSectionSelect,
  onRegisterTileRef,
  onOpenSection,
  onCloseSection,
  renderWishlistSection,
  renderFooterSection,
  renderExpandedSectionBody,
  renderOrnamentMotif,
  isCreativeCanvas = false,
  selectedCreativeElementId = null,
  onSelectCreativeElement,
  onInlineTextUpdate,
  renderCustomBlocksSlot,
}) => {
  const { blockATiles, blockCTiles } = getPremiumTabGridTileGroups(modularTileSections);
  const heroTransform = resolvedConfig.heroImageTransform;
  const heroZoom = (heroTransform?.zoomPct ?? 100) / 100;
  const overlayOpacity = (heroTransform?.overlayOpacityPct ?? 36) / 100;
  const coverSrc = heroImageUrl || coupleImageUrl;
  const readableAccent =
    getRelativeContrastRatio(activeTheme.surfaceBg || canvasBg, primaryColor) >= 3.2
      ? primaryColor
      : accentColor;
  const canvasReadableAccent =
    getRelativeContrastRatio(canvasBg, primaryColor) >= 3.2
      ? primaryColor
      : accentColor;

  const isCompactMobileStudio = isStudioPreview && studioViewport === 'mobile';
  const hideLandingUnderStudioPreview = isStudioPreview && Boolean(activeTileSection);

  const resolveTileCopy = (sec: WebsiteSectionSetting) => {
    const adapted = getCategoryAdaptedSectionCopy(
      sec.id,
      demoData.celebrationCategory,
      guestLang
    );
    const catalogMeta = WEBSITE_SECTION_CATALOG.find((c) => c.id === sec.id);
    const title =
      sec.customHeading && sec.customHeading !== catalogMeta?.defaultHeading
        ? sec.customHeading
        : adapted.title;
    const description =
      sec.customSubtitle && sec.customSubtitle !== catalogMeta?.defaultSubtitle
        ? sec.customSubtitle
        : adapted.subtitle;
    return {
      title,
      description,
      iconId: sec.safeIconId || adapted.defaultIconId,
    };
  };

  const activeExpandedMeta = activeTileSection
    ? modularTileSections.find((s) => s.id === activeTileSection)
    : undefined;
  const activeExpandedTitle = activeExpandedMeta
    ? resolveTileCopy(activeExpandedMeta).title
    : '';

  return (
    <main
      className="relative"
      data-website-layout="premium-tab-grid"
      data-composition={resolvedConfig.compositionType || ''}
    >
      {!hideLandingUnderStudioPreview && (
        <>
          {/* ================================================================
              BLOCK A — CELEBRATION INTRODUCTION
              1. Celebration Header (Name, Honoree / Couple Names, Date)
              2. Cover Photograph
              3. Countdown (Days / Hours / Minutes)
              4. Two Large Side-by-Side Tiles: Itinerary & Location
             ================================================================ */}
          {resolvedConfig.heroDesignId ? (
            <section
              aria-label="Celebration Introduction"
              data-layout-block="block-a-introduction"
              className="relative border-b"
              style={{ borderColor }}
            >
              <HeroDesignRenderer
                demoData={demoData}
                activeTheme={activeTheme}
                resolvedConfig={resolvedConfig}
                celebrationCategoryTag={celebrationCategoryTag}
                hideVenue={hideVenue}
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
                fallbackCountdownDays={fallbackCountdownDays}
                fallbackCountdownHours={fallbackCountdownHours}
                showCountdownBlock={showCountdownBlock}
                isStudioPreview={isStudioPreview}
                studioViewport={studioViewport}
                onStudioSectionSelect={onStudioSectionSelect ? () => onStudioSectionSelect('hero') : undefined}
                renderOrnamentMotif={renderOrnamentMotif}
                isCreativeCanvas={isCreativeCanvas}
                selectedCreativeElementId={selectedCreativeElementId}
                onSelectCreativeElement={onSelectCreativeElement}
                onInlineTextUpdate={onInlineTextUpdate}
              />
              {blockATiles.length > 0 && (
                <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-9 sm:pb-11">
                  <div
                    aria-label="Primary Celebration Quick Tiles"
                    className="grid grid-cols-2 gap-3 md:gap-4 items-stretch"
                  >
                    {blockATiles.map((sec) => {
                      const copy = resolveTileCopy(sec);
                      return (
                        <div
                          key={sec.id}
                          className={blockATiles.length === 1 ? 'col-span-2' : 'h-full'}
                        >
                          <CelebrationSectionTile
                            ref={(node) => onRegisterTileRef(sec.id, node)}
                            sectionId={sec.id}
                            iconId={copy.iconId}
                            title={copy.title}
                            description={copy.description}
                            openLabel={tLabel(guestLang, 'tile_open_indicator')}
                            primaryColor={primaryColor}
                            accentColor={accentColor}
                            surfaceBg={activeTheme.surfaceBg}
                            borderColor={borderColor}
                            isDarkTheme={activeTheme.isDarkTheme}
                            headingFontClass={headingFontClass}
                            cardVariantStyle={cardVariantStyle}
                            animationsEnabled={effectiveAnimationsEnabled}
                            highlight={true}
                            onClick={() => onOpenSection(sec.id)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section
              aria-label="Celebration Introduction"
              data-layout-block="block-a-introduction"
              className={`relative overflow-hidden border-b ${animationEntranceClass}`}
              style={{
                borderColor,
                background:
                  activeTheme.heroBannerGradient ||
                  `linear-gradient(180deg, ${canvasBg} 0%, ${activeTheme.surfaceBg} 100%)`,
              }}
            >
              {effectiveAnimationsEnabled && (
                <LiquidAmbientCanvas
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  secondaryColor={secondaryAccentColor}
                  darkSurface={activeTheme.isDarkTheme}
                  intensity="editorial"
                />
              )}
              <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10 sm:pb-12 space-y-6 sm:space-y-8">
              {/* 1. Celebration Header */}
              <header className="text-center space-y-3 sm:space-y-4">
                {renderOrnamentMotif && (
                  <div className="flex justify-center">{renderOrnamentMotif()}</div>
                )}

                <div
                  className="text-xs sm:text-sm font-semibold tracking-wide flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
                  style={{ color: canvasReadableAccent }}
                >
                  <span>{resolvedConfig.celebrationTitle || celebrationCategoryTag}</span>
                  <span aria-hidden="true">·</span>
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

                <h1
                  onClick={() => isStudioPreview && onStudioSectionSelect?.('hero')}
                  className={`${headingFontClass} ${
                    isCompactMobileStudio
                      ? 'text-3xl sm:text-4xl'
                      : 'text-4xl sm:text-5xl md:text-6xl'
                  } font-bold tracking-tight leading-[1.08] ${
                    isStudioPreview && onStudioSectionSelect ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''
                  }`}
                >
                  {demoData.coupleNames}
                </h1>

                {demoData.hashtag && (
                  <div
                    className="text-xs font-semibold tracking-widest uppercase opacity-75"
                    style={{ color: canvasReadableAccent }}
                  >
                    {demoData.hashtag}
                  </div>
                )}

                {demoData.welcomeNote && (
                  <p className="max-w-2xl mx-auto text-sm sm:text-base opacity-85 leading-relaxed pt-1">
                    {demoData.welcomeNote}
                  </p>
                )}
              </header>

              {/* 2. Cover Photograph */}
              <div
                onClick={() => isStudioPreview && onStudioSectionSelect?.('hero')}
                className={`rounded-2xl sm:rounded-3xl overflow-hidden border-2 shadow-md relative aspect-16/9 ${
                  isStudioPreview && onStudioSectionSelect ? 'cursor-pointer' : ''
                }`}
                style={{
                  borderColor: accentColor,
                  background: `linear-gradient(135deg, ${primaryColor}20, ${accentColor}20, ${secondaryAccentColor}20)`,
                }}
              >
                {coverSrc ? (
                  <OptimizedPicture
                    src={coverSrc}
                    alt={`${demoData.coupleNames} celebration cover`}
                    className="w-full h-full object-cover"
                    style={{
                      objectPosition: getImageObjectPositionCss(heroTransform?.focalPoint),
                      transform: `scale(${heroZoom})`,
                    }}
                    loading="eager"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                      Cover Photograph Placeholder
                    </span>
                    <span className="text-xs mt-1">
                      Upload a cover photo or choose a curated photograph in the editor
                    </span>
                  </div>
                )}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(to top, rgba(16, 10, 8, ${
                      overlayOpacity * 0.42
                    }) 0%, transparent 55%)`,
                  }}
                />
              </div>

              {/* 3. Celebration Countdown (Days / Hours / Minutes) */}
              {showCountdownBlock && (
                <div
                  id="sec-countdown"
                  className="rounded-2xl border p-4 sm:p-6 space-y-3 sm:space-y-4"
                  style={cardVariantStyle}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-center sm:text-left">
                    <div className="inline-flex items-center justify-center sm:justify-start gap-2">
                      <Clock
                        className="w-4 h-4 shrink-0"
                        style={{ color: readableAccent }}
                        aria-hidden="true"
                      />
                      <span
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: readableAccent }}
                      >
                        {phase5Countdown.phase === 'celebration_day'
                          ? tLabel(guestLang, 'countdown_title_today')
                          : phase5Countdown.phase === 'post_celebration'
                          ? tLabel(guestLang, 'countdown_title_post')
                          : tLabel(guestLang, 'countdown_title_upcoming')}
                      </span>
                    </div>
                    <span className="text-xs opacity-75">
                      {guestLang === 'hi'
                        ? phase5Countdown.headlineHi
                        : phase5Countdown.headlineEn}
                    </span>
                  </div>

                  {phase5Countdown.phase === 'upcoming' ? (
                    <div className="grid grid-cols-3 gap-2.5 sm:gap-4 tabular-nums">
                      <div
                        className="rounded-xl border py-3 px-2 text-center"
                        style={{ borderColor, backgroundColor: canvasBg }}
                      >
                        <div
                          className="text-2xl sm:text-3xl font-bold leading-none"
                          style={{ color: canvasReadableAccent }}
                        >
                          {phase5Countdown.days || fallbackCountdownDays}
                        </div>
                        <div className="text-[10px] sm:text-xs uppercase tracking-wider opacity-70 mt-1.5 font-semibold">
                          {tLabel(guestLang, 'countdown_days')}
                        </div>
                      </div>
                      <div
                        className="rounded-xl border py-3 px-2 text-center"
                        style={{ borderColor, backgroundColor: canvasBg }}
                      >
                        <div
                          className="text-2xl sm:text-3xl font-bold leading-none"
                          style={{ color: canvasReadableAccent }}
                        >
                          {phase5Countdown.hours || fallbackCountdownHours}
                        </div>
                        <div className="text-[10px] sm:text-xs uppercase tracking-wider opacity-70 mt-1.5 font-semibold">
                          {tLabel(guestLang, 'countdown_hours')}
                        </div>
                      </div>
                      <div
                        className="rounded-xl border py-3 px-2 text-center"
                        style={{ borderColor, backgroundColor: canvasBg }}
                      >
                        <div
                          className="text-2xl sm:text-3xl font-bold leading-none"
                          style={{ color: canvasReadableAccent }}
                        >
                          {phase5Countdown.minutes}
                        </div>
                        <div className="text-[10px] sm:text-xs uppercase tracking-wider opacity-70 mt-1.5 font-semibold">
                          {tLabel(guestLang, 'countdown_minutes')}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="rounded-xl border py-3 px-4 text-center text-xs sm:text-sm font-bold"
                      style={{
                        borderColor: accentColor,
                        color: canvasReadableAccent,
                        backgroundColor: canvasBg,
                      }}
                    >
                      {phase5Countdown.phase === 'celebration_day'
                        ? guestLang === 'hi'
                          ? 'शुभ उत्सव आज है!'
                          : 'Auspicious Celebration Today!'
                        : tLabel(guestLang, 'post_celebration_badge')}
                    </div>
                  )}
                </div>
              )}

              {/* 4. Block A Two Large Side-by-Side Tiles: Itinerary & Location */}
              {blockATiles.length > 0 && (
                <div
                  aria-label="Primary Celebration Quick Tiles"
                  className="grid grid-cols-2 gap-3 md:gap-4 items-stretch"
                >
                  {blockATiles.map((sec) => {
                    const copy = resolveTileCopy(sec);
                    return (
                      <div
                        key={sec.id}
                        className={blockATiles.length === 1 ? 'col-span-2' : 'h-full'}
                      >
                        <CelebrationSectionTile
                          ref={(node) => onRegisterTileRef(sec.id, node)}
                          sectionId={sec.id}
                          iconId={copy.iconId}
                          title={copy.title}
                          description={copy.description}
                          openLabel={tLabel(guestLang, 'tile_open_indicator')}
                          primaryColor={primaryColor}
                          accentColor={accentColor}
                          surfaceBg={activeTheme.surfaceBg}
                          borderColor={borderColor}
                          isDarkTheme={activeTheme.isDarkTheme}
                          headingFontClass={headingFontClass}
                          cardVariantStyle={cardVariantStyle}
                          animationsEnabled={effectiveAnimationsEnabled}
                          highlight={true}
                          onClick={() => onOpenSection(sec.id)}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          )}

          {/* Custom Blocks Slot: After Hero */}
          {renderCustomBlocksSlot?.('after_hero')}

          {/* Custom Blocks Slot: Before Wishlist */}
          {renderCustomBlocksSlot?.('before_wishlist')}

          {/* ================================================================
              BLOCK B — GIFT WISHLIST
              Full-width directly visible immediately below Block A & above Block C
             ================================================================ */}
          {showWishlistBlock && (
            <CanvasInteractiveElement
              elementId="section:wishlist"
              creativeConfigOverride={resolvedConfig.creativeStudio}
              viewportOverride={studioViewport}
              enableResize={false}
              selection={{
                kind: 'section',
                elementId: 'section:wishlist',
                sectionId: 'wishlist',
                label: 'Gift Wishlist Section',
              }}
            >
              <div
                id="sec-wishlist"
                data-layout-block="block-b-wishlist"
                onClick={() => {
                  if (!isCreativeCanvas && isStudioPreview) onStudioSectionSelect?.('wishlist');
                }}
                className={
                  isStudioPreview && onStudioSectionSelect
                    ? 'cursor-pointer'
                    : undefined
                }
              >
                {renderWishlistSection()}
              </div>
            </CanvasInteractiveElement>
          )}

          {/* Custom Blocks Slot: After Wishlist */}
          {renderCustomBlocksSlot?.('after_wishlist')}

          {/* ================================================================
              BLOCK C — REMAINING INTERACTIVE SECTION TILES
              Strict 2-column paired tile grid across all viewports
             ================================================================ */}
          {blockCTiles.length > 0 && (
            <section
              aria-label="Celebration Interactive Sections"
              data-layout-block="block-c-tiles"
              className={`max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 ${animationEntranceClass}`}
            >
              <div className="text-center mb-6 sm:mb-8 space-y-1.5">
                <div
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: canvasReadableAccent }}
                >
                  {celebrationCategoryTag} · {demoData.weddingDate}
                </div>
                <h2 className={`${headingFontClass} text-2xl sm:text-3xl font-bold`}>
                  {tLabel(guestLang, 'tile_explore_sections')}
                </h2>
                <p className="text-xs sm:text-sm opacity-75 max-w-xl mx-auto">
                  {tLabel(guestLang, 'tile_explore_sections_sub')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 md:gap-4 items-stretch">
                {blockCTiles.map((sec) => {
                  const copy = resolveTileCopy(sec);
                  return (
                    <CelebrationSectionTile
                      key={sec.id}
                      ref={(node) => onRegisterTileRef(sec.id, node)}
                      sectionId={sec.id}
                      iconId={copy.iconId}
                      title={copy.title}
                      description={copy.description}
                      openLabel={tLabel(guestLang, 'tile_open_indicator')}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      surfaceBg={activeTheme.surfaceBg}
                      borderColor={borderColor}
                      isDarkTheme={activeTheme.isDarkTheme}
                      headingFontClass={headingFontClass}
                      cardVariantStyle={cardVariantStyle}
                      animationsEnabled={effectiveAnimationsEnabled}
                      highlight={sec.id === 'direct_shagun'}
                      onClick={() => onOpenSection(sec.id)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Custom Blocks Slot: Before Footer */}
          {renderCustomBlocksSlot?.('before_footer')}

          {/* ShagunShri Signature / White-Label Footer */}
          {showFooterBlock && renderFooterSection()}
        </>
      )}

      {/* ====================================================================
          DEDICATED EXPANDED SINGLE-SECTION PANEL
          Mobile: full-screen panel with prominent Back button
          Desktop: spacious centered modal panel (explicit min-height & flex-auto
                   prevent CSS flex-1 0%-basis collapse under md:h-auto)
         ==================================================================== */}
      {activeTileSection && (() => {
        const renderedSectionNode = renderExpandedSectionBody(activeTileSection);
        return (
          <div
            ref={isStudioPreview ? studioExpandedViewRef : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={activeExpandedTitle || `Section view: ${activeTileSection}`}
            data-expanded-section={activeTileSection}
            className={
              isStudioPreview
                ? 'relative z-40 w-full min-h-[540px]'
                : 'fixed inset-0 z-40 md:bg-black/65 md:backdrop-blur-sm md:flex md:items-center md:justify-center md:p-6'
            }
            onClick={() => {
              if (!isStudioPreview) onCloseSection();
            }}
          >
            <div
              className={
                isStudioPreview
                  ? 'w-full min-h-[540px] flex flex-col'
                  : 'w-full h-full md:h-auto md:min-h-[300px] md:max-h-[90vh] md:max-w-5xl md:rounded-3xl md:border overflow-hidden flex flex-col shadow-2xl'
              }
              style={{
                backgroundColor: canvasBg,
                borderColor,
                color: textColor,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Back & Close Bar */}
              <div
                className="sticky top-0 z-10 px-4 sm:px-6 py-3 border-b flex items-center justify-between gap-3 shrink-0 backdrop-blur-md"
                style={{
                  backgroundColor: `${activeTheme.surfaceBg}F5`,
                  borderColor,
                }}
              >
                <button
                  type="button"
                  onClick={onCloseSection}
                  className={`min-h-[44px] px-3.5 py-2 border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0 ${buttonRadiusClass}`}
                  style={{
                    borderColor,
                    backgroundColor: canvasBg,
                    color: canvasReadableAccent,
                  }}
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>{tLabel(guestLang, 'tile_back_to_page')}</span>
                </button>

                <div className="min-w-0 text-center hidden sm:block px-2">
                  <div className="text-xs font-semibold truncate">
                    {activeExpandedTitle || demoData.coupleNames}
                  </div>
                  <div className="text-[11px] opacity-65 truncate">
                    {demoData.coupleNames}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onCloseSection}
                  aria-label={tLabel(guestLang, 'tile_close_section')}
                  className="min-h-[44px] min-w-[44px] rounded-xl border inline-flex items-center justify-center cursor-pointer hover:opacity-80 shrink-0"
                  style={{ borderColor, backgroundColor: canvasBg }}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Dedicated Single Section Body (flex-auto preserves natural content height under md:h-auto) */}
              <div
                data-expanded-section-body="true"
                className="flex-auto min-h-0 overflow-y-auto"
              >
                {renderedSectionNode || (
                  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 text-center space-y-3">
                    <h3 className={`${headingFontClass} text-2xl font-bold`}>
                      {activeExpandedTitle || 'Section Details'}
                    </h3>
                    <p className="text-sm opacity-75">
                      This section currently has no published entries configured by the host.
                    </p>
                    <button
                      type="button"
                      onClick={onCloseSection}
                      className={`px-4 py-2 text-xs font-semibold text-white cursor-pointer ${buttonRadiusClass}`}
                      style={{ backgroundColor: primaryColor }}
                    >
                      {tLabel(guestLang, 'tile_back_to_page')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
};
