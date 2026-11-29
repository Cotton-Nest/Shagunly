import React, { useState } from 'react';
import {
  SavedWeddingCard,
  WEDDING_CARD_FORMATS,
  WeddingCardTemplateSpec,
  WeddingCardEventCategory,
  resolveCardTemplate,
  formatCleanVenueAndCity,
  formatCleanCeremonyTitle,
  isValidDesignatedCouplePhoto,
} from '../data/weddingCardData';
import {
  getCelebrationProfile,
  formatHonoreeDisplayNames,
} from '../data/celebrationProfiles';
import { buildQrSvgMarkup } from '../utils/qrCodeGenerator';
import { formatDisplayWeddingUrl } from '../utils/slugEngine';
import { ShagunShriSimplifiedIcon } from './ShagunShriLogo';

export interface WeddingCardCanvasPreviewProps {
  card: SavedWeddingCard;
  customTemplates?: WeddingCardTemplateSpec[];
  activePageIndex?: number;
  onPageChange?: (pageIndex: number) => void;
  isInteractiveWebCard?: boolean;
  onVisitWeddingWebsite?: (weddingSlug: string) => void;
  compactThumbnailMode?: boolean;
}

export const WeddingCardCanvasPreview: React.FC<WeddingCardCanvasPreviewProps> = ({
  card,
  customTemplates,
  activePageIndex = 0,
  onPageChange,
  isInteractiveWebCard = false,
  onVisitWeddingWebsite,
  compactThumbnailMode = false,
}) => {
  const [imgLoadFailed, setImgLoadFailed] = useState(false);
  const template = resolveCardTemplate(card.templateId, customTemplates);
  const activeProfile = getCelebrationProfile(card.celebrationCategory);
  const resolvedDisplayNames =
    card.coupleNamesDisplay ||
    formatHonoreeDisplayNames(
      card.partnerOneName,
      card.partnerTwoName,
      card.celebrationCategory
    );
  const isWeddingCategory = activeProfile.slug === 'wedding';
  const formatSpec =
    WEDDING_CARD_FORMATS.find((f) => f.id === card.formatId) || WEDDING_CARD_FORMATS[0];

  const effectiveLayoutMode =
    card.layoutMode ||
    (card.cardMode === 'multi-page' || card.formatId === 'multi-page'
      ? 'multi-page'
      : 'detailed');

  const isMulti =
    effectiveLayoutMode === 'multi-page' ||
    card.cardMode === 'multi-page' ||
    card.formatId === 'multi-page';
  const isCompactMode = effectiveLayoutMode === 'compact' && !isMulti;

  const bg = card.backgroundColor || template.backgroundColor;
  const secondaryBg = card.secondaryBgColor || template.secondaryBgColor;
  const primaryText = card.primaryTextColor || template.primaryTextColor;
  const secondaryText = card.secondaryTextColor || template.secondaryTextColor;
  const gold = card.accentGoldColor || template.accentGoldColor;

  const isDarkTheme =
    bg.toLowerCase() === '#4a1222' ||
    bg.toLowerCase() === '#5b1a28' ||
    bg.toLowerCase() === '#13233a' ||
    bg.toLowerCase() === '#1a1417' ||
    bg.toLowerCase() === '#262626';

  const headingFontStyle: React.CSSProperties = {
    fontFamily:
      card.fontStyle === 'modern-editorial'
        ? '"Poppins", "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif'
        : '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif',
  };

  const bodyFontStyle: React.CSSProperties = {
    fontFamily: '"Poppins", "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif',
  };

  const scaleClass =
    card.fontSizeScale === 'small'
      ? 'text-[94%]'
      : card.fontSizeScale === 'large'
        ? 'text-[106%]'
        : 'text-[100%]';

  // Recommended QR code size proportional to card preview (equivalent to 220-280px on 1080px card)
  const qrPreviewPx =
    card.qrCodeSize === 'small' ? 116 : card.qrCodeSize === 'large' ? 148 : 132;

  // Always encode the full working personalised URL in pure black (#000000) on solid white (#FFFFFF)
  const qrSvgString = buildQrSvgMarkup(
    card.personalisedWebsiteUrl,
    '#000000',
    '#FFFFFF',
    gold
  );

  // Clean display URL without https:// prefix while preserving full clickable href
  const displayWebsiteUrl = formatDisplayWeddingUrl(card.personalisedWebsiteUrl);

  // Deduplicated venue and city
  const { venueLine, cityLine, combinedLine } = formatCleanVenueAndCity(
    card.weddingVenue,
    card.city
  );

  // Ensure wishlist product images are never rendered as couple photos
  const hasValidCouplePhoto =
    card.showCouplePhoto &&
    !isCompactMode &&
    !imgLoadFailed &&
    isValidDesignatedCouplePhoto(card.couplePhotoUrl);

  // Render ceremony-specific SVG icon in gold
  const renderCeremonyIcon = (category: WeddingCardEventCategory, title: string) => {
    const lower = `${category} ${title}`.toLowerCase();
    if (lower.includes('haldi')) {
      return (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
        </svg>
      );
    }
    if (lower.includes('mehendi') || lower.includes('mehndi')) {
      return (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8">
          <path d="M12 3c2.5 3.5 4 6.5 0 11-4-4.5-2.5-7.5 0-11z" />
          <path d="M12 14c3.5-2.5 6.5-1.5 7 2-2.5 2-5.5 1.5-7-2z" />
          <path d="M12 14c-3.5-2.5-6.5-1.5-7 2 2.5 2 5.5 1.5 7-2z" />
          <path d="M12 14v7" />
        </svg>
      );
    }
    if (lower.includes('sangeet') || lower.includes('cocktail')) {
      return (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    }
    if (lower.includes('engagement') || lower.includes('ring')) {
      return (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8">
          <circle cx="12" cy="14" r="6" />
          <path d="M9 6l3-3 3 3-3 2-3-2z" />
        </svg>
      );
    }
    if (lower.includes('reception')) {
      return (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8">
          <path d="M8 21h8M12 15v6M5 4h14l-2 7a5 5 0 0 1-10 0L5 4z" />
        </svg>
      );
    }
    // Default wedding / muhurat symbol
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8">
        <path d="M12 3l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L12 3z" />
      </svg>
    );
  };

  // Section A Top Decorative Wedding Symbol
  const renderTraditionalOpeningOrnament = () => {
    if (!card.showFloralIllustrations) return null;
    return (
      <div className="flex flex-col items-center justify-center" aria-hidden="true">
        <svg className="w-44 h-9" viewBox="0 0 220 44" fill="none">
          <path d="M12 24H78M142 24H208" stroke={gold} strokeWidth="1.3" />
          <circle cx="84" cy="24" r="2.2" fill={gold} />
          <circle cx="136" cy="24" r="2.2" fill={gold} />
          {/* Auspicious Kalash / Lotus Emblem */}
          <path
            d="M110 6C116 14 121 19 110 31C99 19 104 14 110 6Z"
            stroke={gold}
            strokeWidth="1.6"
            fill={gold}
            fillOpacity="0.22"
          />
          <path
            d="M110 28C119 19 127 21 129 27C122 32 115 31 110 28Z"
            stroke={gold}
            strokeWidth="1.3"
          />
          <path
            d="M110 28C101 19 93 21 91 27C98 32 105 31 110 28Z"
            stroke={gold}
            strokeWidth="1.3"
          />
        </svg>
      </div>
    );
  };

  // Decorative divider under Couple Names
  const renderUnderNameDivider = () => (
    <div className="flex items-center justify-center gap-2.5 w-full my-0.5" aria-hidden="true">
      <span className="h-[1px] w-16 sm:w-24 opacity-80" style={{ backgroundColor: gold }} />
      <span className="w-2 h-2 rotate-45 inline-block" style={{ backgroundColor: gold }} />
      <span className="h-[1px] w-16 sm:w-24 opacity-80" style={{ backgroundColor: gold }} />
    </div>
  );

  // Outer Frame Border Geometry matching Royal Heritage & all 10 templates
  const getInnerFrameStyle = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      borderColor: gold,
      backgroundColor: `${secondaryBg}55`,
    };
    switch (card.borderStyle) {
      case 'mughlai-arch':
        return {
          ...base,
          borderWidth: '2px',
          borderStyle: 'solid',
          borderRadius: '18px',
          boxShadow: `inset 0 0 0 5px ${bg}, inset 0 0 0 6.5px ${gold}99`,
        };
      case 'floral-corner':
      case 'scalloped-pastel':
        return {
          ...base,
          borderWidth: '2px',
          borderStyle: 'solid',
          borderRadius: '24px',
          boxShadow: `inset 0 0 0 4px ${bg}, inset 0 0 0 5px ${gold}80`,
        };
      case 'traditional-festive':
      case 'palace-pillars':
        return {
          ...base,
          borderWidth: '2.5px',
          borderStyle: 'solid',
          borderRadius: '14px',
          boxShadow: `inset 0 0 0 5px ${bg}, inset 0 0 0 6.5px ${gold}`,
        };
      default:
        return {
          ...base,
          borderWidth: '1.5px',
          borderStyle: 'solid',
          borderRadius: '16px',
          boxShadow: `inset 0 0 0 4px ${bg}, inset 0 0 0 5px ${gold}88`,
        };
    }
  };

  const alignClass =
    card.sectionAlignment === 'left'
      ? 'text-left items-start'
      : 'text-center items-center';

  // Section D — Wedding Events (Compact, structured layout without internal category tags)
  const renderSectionDEvents = (fullPageMode = false) => {
    if (isCompactMode && !fullPageMode) return null;
    if (!card.showEventsSection || card.events.length === 0) return null;

    const displayedEvents = fullPageMode ? card.events : card.events.slice(0, 3);

    return (
      <div className="w-full space-y-2 pt-1">
        {/* Section D Header with gold ornament lines */}
        <div className="flex items-center justify-center gap-2.5">
          <span className="h-[1px] flex-1 max-w-14 opacity-60" style={{ backgroundColor: gold }} />
          <span
            style={headingFontStyle}
            className="text-sm sm:text-base font-bold tracking-wide"
          >
            <span style={{ color: gold }}>
              {fullPageMode
                ? isWeddingCategory
                  ? 'Wedding Ceremonies & Celebrations'
                  : `${activeProfile.shortTag} Schedule & Gatherings`
                : isWeddingCategory
                  ? 'Wedding Events'
                  : 'Celebration Schedule'}
            </span>
          </span>
          <span className="h-[1px] flex-1 max-w-14 opacity-60" style={{ backgroundColor: gold }} />
        </div>

        {/* Structured Compact Ceremonies Grid */}
        <div
          className={`w-full rounded-xl border p-2.5 sm:p-3 grid gap-2.5 ${
            displayedEvents.length === 3 && !fullPageMode
              ? 'grid-cols-1 sm:grid-cols-3'
              : displayedEvents.length >= 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1'
          }`}
          style={{
            borderColor: `${gold}66`,
            backgroundColor: isDarkTheme ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.65)',
          }}
        >
          {displayedEvents.map((ev, index) => {
            const cleanTitle = formatCleanCeremonyTitle(ev.eventName);
            const evVenueClean = formatCleanVenueAndCity(ev.venue, '').venueLine;
            return (
              <div
                key={ev.id}
                className={`flex flex-col items-center text-center px-2 py-1 space-y-0.5 ${
                  index > 0 && displayedEvents.length > 1
                    ? 'sm:border-l border-t sm:border-t-0 pt-2 sm:pt-1'
                    : ''
                }`}
                style={{ borderColor: `${gold}40` }}
              >
                <div className="flex items-center justify-center gap-1.5">
                  {renderCeremonyIcon(ev.category, cleanTitle)}
                  <span
                    style={{ ...headingFontStyle, color: primaryText }}
                    className="font-bold text-sm sm:text-[15px] leading-snug"
                  >
                    {cleanTitle}
                  </span>
                </div>

                {(ev.date || ev.time) && (
                  <div
                    style={{ ...bodyFontStyle, color: secondaryText }}
                    className="text-[11px] sm:text-xs font-medium leading-tight"
                  >
                    {[ev.date, ev.time].filter(Boolean).join(' · ')}
                  </div>
                )}

                {evVenueClean && (
                  <div
                    style={{ ...bodyFontStyle, color: secondaryText }}
                    className="text-[10px] sm:text-[11px] opacity-90 leading-tight"
                  >
                    {evVenueClean}
                  </div>
                )}

                {ev.dressCode && (
                  <div
                    style={{ ...bodyFontStyle, color: gold }}
                    className="text-[10px] font-medium italic leading-tight"
                  >
                    {ev.dressCode}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Section E — Your Blessings, Our Dreams (Ornate framed section + Scannable QR + Gold URL Pill)
  const renderSectionEShagunAndQr = () => {
    if (!card.shagunSectionEnabled) return null;

    // Gold pill container with deep maroon text for Royal Heritage / dark templates
    const urlPillBg = isDarkTheme ? gold : '#782F40';
    const urlPillText = isDarkTheme ? '#380C18' : '#FAF7F2';

    return (
      <div
        className="w-full rounded-xl p-3.5 sm:p-4 border-[1.5px] transition-all space-y-2.5 relative"
        style={{
          backgroundColor: isDarkTheme ? 'rgba(38, 8, 17, 0.55)' : 'rgba(255, 255, 255, 0.85)',
          borderColor: gold,
          boxShadow: `inset 0 0 0 3px ${bg}66, inset 0 0 0 4px ${gold}55`,
        }}
      >
        {/* Heading: Your Blessings, Our Dreams */}
        <div className="flex items-center justify-center gap-2">
          <span className="h-[1px] w-6 sm:w-10 opacity-75" style={{ backgroundColor: gold }} />
          <h3
            style={{ ...headingFontStyle, color: isDarkTheme ? gold : primaryText }}
            className="font-bold text-base sm:text-lg tracking-wide"
          >
            {card.shagunSectionTitle || 'Your Blessings, Our Dreams'}
          </h3>
          <span className="h-[1px] w-6 sm:w-10 opacity-75" style={{ backgroundColor: gold }} />
        </div>

        {/* Polite Shagun Message */}
        {card.shagunRequestMessage && (
          <p
            className="text-xs sm:text-[13px] leading-relaxed max-w-md mx-auto"
            style={{
              color: isDarkTheme ? primaryText : secondaryText,
              fontFamily: '"Poppins", "Noto Serif Devanagari", sans-serif',
            }}
          >
            {card.shagunRequestMessage}
          </p>
        )}

        {/* Scannable Black-on-White QR Code + Caption + Highlighted Rounded Website URL Container */}
        {(card.showQrCode || card.showWebsiteUrl) && (
          <div
            className={`pt-1 flex flex-col gap-2 ${
              card.qrCodePosition === 'left'
                ? 'items-start text-left'
                : card.qrCodePosition === 'right'
                  ? 'items-end text-right'
                  : 'items-center text-center'
            }`}
          >
            {card.showQrCode && (
              <div
                className="p-2 rounded-xl bg-white shadow-sm inline-flex items-center justify-center"
                style={{
                  border: `2px solid ${gold}`,
                  width: qrPreviewPx,
                  height: qrPreviewPx,
                }}
                title={`Scannable QR Code for ${card.personalisedWebsiteUrl}`}
              >
                <div
                  className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: qrSvgString }}
                />
              </div>
            )}

            {card.qrCodeCaption && (
              <div
                style={{ ...bodyFontStyle, color: secondaryText }}
                className="text-[11px] sm:text-xs font-medium tracking-wide"
              >
                {card.qrCodeCaption}
              </div>
            )}

            {card.showWebsiteUrl && card.personalisedWebsiteUrl && (
              <a
                href={card.personalisedWebsiteUrl}
                onClick={(e) => {
                  if (onVisitWeddingWebsite) {
                    e.preventDefault();
                    onVisitWeddingWebsite(card.weddingSlug);
                  }
                }}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  ...bodyFontStyle,
                  backgroundColor: urlPillBg,
                  color: urlPillText,
                  borderColor: gold,
                }}
                className="max-w-full px-4 py-1.5 rounded-full border text-xs sm:text-[13px] font-bold tracking-wide shadow-xs break-all text-center leading-snug transition-transform hover:scale-[1.01]"
              >
                {displayWebsiteUrl}
              </a>
            )}

            {isInteractiveWebCard && (
              <div className="pt-1">
                <a
                  href={card.personalisedWebsiteUrl}
                  onClick={(e) => {
                    if (onVisitWeddingWebsite) {
                      e.preventDefault();
                      onVisitWeddingWebsite(card.weddingSlug);
                    }
                  }}
                  style={bodyFontStyle}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold shadow-xs transition-transform active:scale-98 cursor-pointer border"
                >
                  <span style={{ color: isDarkTheme ? gold : primaryText }}>
                    {isWeddingCategory ? 'Explore Our Wedding Wishlist →' : 'Explore Our Wishlist →'}
                  </span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Multi-Page Navigation Tabs when Multi-Page mode is active */}
      {isMulti && !compactThumbnailMode && (
        <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-xl bg-white border border-[#E4D5C3] shadow-2xs">
          {[
            { idx: 0, label: 'Page 1: Main Invitation' },
            { idx: 1, label: 'Page 2: Ceremonies' },
            { idx: 2, label: 'Page 3: Shagun & QR' },
          ].map((p) => (
            <button
              key={p.idx}
              type="button"
              onClick={() => onPageChange && onPageChange(p.idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activePageIndex === p.idx
                  ? 'bg-[#782F40] text-[#FAF7F2]'
                  : 'text-[#262626]/75 hover:text-[#782F40]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Wedding Card Surface — Content-Aware Spacing (Zero Excessive Blank Space) */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl shadow-lg transition-all p-3 sm:p-4 flex flex-col ${scaleClass}`}
        style={{
          backgroundColor: bg,
          color: primaryText,
          aspectRatio: compactThumbnailMode ? undefined : formatSpec.aspectRatioCss,
          maxWidth: card.formatId === 'landscape' ? 760 : 480,
        }}
      >
        <div
          className={`w-full flex-1 px-4 py-4 sm:px-5 sm:py-5 flex flex-col justify-evenly gap-3 ${alignClass}`}
          style={getInnerFrameStyle()}
        >
          {/* ===============================================================
              SECTION A — TRADITIONAL OPENING
          =============================================================== */}
          <div className={`w-full space-y-1 flex flex-col ${alignClass}`}>
            {renderTraditionalOpeningOrnament()}

            {card.showAuspiciousInvocation !== false && card.auspiciousInvocation && (
              <div
                className="text-xs sm:text-[13px] font-semibold tracking-wider"
                style={{
                  color: gold,
                  fontFamily: '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif',
                }}
              >
                {card.auspiciousInvocation}
              </div>
            )}

            {(!isMulti || activePageIndex === 0) && !isCompactMode && (
              <>
                {(card.partnerOneParents || card.partnerTwoParents) && (
                  <div
                    style={{ ...bodyFontStyle, color: secondaryText }}
                    className="text-[11px] sm:text-xs font-medium leading-snug pt-0.5"
                  >
                    {[card.partnerOneParents, card.partnerTwoParents].filter(Boolean).join('  &  ')}
                  </div>
                )}

                {card.familyHostLine && (
                  <p
                    style={{ ...bodyFontStyle, color: secondaryText }}
                    className="text-[11px] sm:text-xs max-w-md leading-snug opacity-95"
                  >
                    {card.familyHostLine}
                  </p>
                )}
              </>
            )}
          </div>

          {/* ===============================================================
              PAGE 1 OR SINGLE-PAGE CONTENT: SECTIONS B, C, D, E
          =============================================================== */}
          {(!isMulti || activePageIndex === 0) && (
            <div className={`w-full space-y-3 flex flex-col ${alignClass}`}>
              {/* SECTION B — COUPLE INTRODUCTION */}
              <div className={`w-full space-y-1.5 flex flex-col ${alignClass}`}>
                {/* Designated Couple Photograph with Double Gold Border */}
                {hasValidCouplePhoto && (
                  <div className="py-0.5">
                    <div
                      className="p-1 rounded-full inline-block"
                      style={{
                        border: `1.5px solid ${gold}`,
                        boxShadow: `0 0 12px ${gold}33`,
                      }}
                    >
                      <div
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden"
                        style={{ border: `2px solid ${gold}` }}
                      >
                        <img
                          src={card.couplePhotoUrl}
                          alt={resolvedDisplayNames}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          onError={() => setImgLoadFailed(true)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Honoree Name(s) in Large Elegant Serif Typography */}
                <h2
                  style={{
                    ...headingFontStyle,
                    color: primaryText,
                  }}
                  className="text-3xl sm:text-4xl font-bold tracking-tight leading-none text-balance pt-0.5"
                >
                  {resolvedDisplayNames}
                </h2>

                {/* Decorative Divider Beneath Names */}
                {renderUnderNameDivider()}

                {/* Short Personalised Welcome Message */}
                {card.invitationWording && (
                  <p
                    style={{ ...headingFontStyle, color: secondaryText }}
                    className="italic text-xs sm:text-sm max-w-md leading-snug px-1"
                  >
                    {card.invitationWording}
                  </p>
                )}
              </div>

              {/* SECTION C — WEDDING DETAILS (With Calendar & Location Icons, Deduplicated City) */}
              <div
                className="w-full px-3.5 py-2.5 rounded-xl border space-y-1.5"
                style={{
                  borderColor: `${gold}66`,
                  backgroundColor: isDarkTheme
                    ? 'rgba(255, 255, 255, 0.05)'
                    : 'rgba(255, 255, 255, 0.65)',
                }}
              >
                {/* Wedding Date & Time with Calendar Icon */}
                <div className="flex items-center justify-center gap-2">
                  <svg
                    className="w-4 h-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={gold}
                    strokeWidth="2"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                  <span
                    style={{ ...bodyFontStyle, color: primaryText }}
                    className="font-semibold text-xs sm:text-sm tracking-wide"
                  >
                    {[card.weddingDate, card.weddingTime].filter(Boolean).join('  |  ')}
                  </span>
                </div>

                {/* Wedding Venue & City with Location Pin Icon (Automatically Wrapped & Deduplicated) */}
                {combinedLine && (
                  <div className="flex items-start justify-center gap-1.5 text-center">
                    <svg
                      className="w-4 h-4 shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={gold}
                      strokeWidth="2"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <div
                      style={{ ...bodyFontStyle, color: secondaryText }}
                      className="text-xs sm:text-[13px] font-medium leading-snug max-w-sm"
                    >
                      {venueLine && cityLine ? (
                        <>
                          <span>{venueLine}</span>
                          <span className="block text-[11px] opacity-90">{cityLine}</span>
                        </>
                      ) : (
                        <span>{combinedLine}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION D & SECTION E Ordering for Single-Page */}
              {!isMulti &&
                card.shagunSectionPlacement === 'above-events' &&
                renderSectionEShagunAndQr()}
              {!isMulti && renderSectionDEvents(false)}
              {!isMulti &&
                card.shagunSectionPlacement !== 'above-events' &&
                renderSectionEShagunAndQr()}
            </div>
          )}

          {/* MULTI-PAGE PAGE 2: DEDICATED WEDDING EVENTS & CEREMONIES */}
          {isMulti && activePageIndex === 1 && (
            <div className="w-full py-2 space-y-4">
              <div className="space-y-1 text-center">
                <h3
                  style={{ ...headingFontStyle, color: primaryText }}
                  className="text-2xl sm:text-3xl font-bold"
                >
                  {resolvedDisplayNames}
                </h3>
                {renderUnderNameDivider()}
              </div>
              {renderSectionDEvents(true)}
            </div>
          )}

          {/* MULTI-PAGE PAGE 3: DEDICATED SHAGUN & QR CODE */}
          {isMulti && activePageIndex === 2 && (
            <div className="w-full py-2 space-y-4">
              <div className="space-y-1 text-center">
                <h3
                  style={{ ...headingFontStyle, color: primaryText }}
                  className="text-2xl sm:text-3xl font-bold"
                >
                  {resolvedDisplayNames}
                </h3>
                {renderUnderNameDivider()}
              </div>
              {renderSectionEShagunAndQr()}
            </div>
          )}

          {/* ===============================================================
              SECTION F — SHAGUNSHRI BRANDING
              "ShagunShri | Shagun se sapno tak..."
          =============================================================== */}
          <div
            className="w-full pt-2 border-t flex items-center justify-center gap-2 text-center"
            style={{ borderColor: `${gold}45` }}
          >
            <ShagunShriSimplifiedIcon
              variant={isDarkTheme ? 'dark' : 'dark'}
              className="w-4 h-4 shrink-0 rounded-full"
            />
            <span
              style={{
                ...headingFontStyle,
                color: isDarkTheme ? '#FAF7F2' : '#782F40',
              }}
              className="font-bold text-xs tracking-wide"
            >
              ShagunShri
            </span>
            <span aria-hidden="true" style={{ color: gold }} className="text-xs font-bold">
              |
            </span>
            <span
              style={{
                ...headingFontStyle,
                color: isDarkTheme ? '#EEDCC7' : '#9C6A2C',
              }}
              className="font-semibold italic text-xs tracking-wide"
            >
              Shagun se sapno tak...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
