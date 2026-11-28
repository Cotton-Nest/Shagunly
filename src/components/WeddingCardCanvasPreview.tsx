import React from 'react';
import {
  SavedWeddingCard,
  WEDDING_CARD_FORMATS,
  WeddingCardTemplateSpec,
  resolveCardTemplate,
} from '../data/weddingCardData';
import { buildQrSvgMarkup } from '../utils/qrCodeGenerator';
import { ShagunShriSimplifiedIcon } from './ShagunShriLogo';

interface WeddingCardCanvasPreviewProps {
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
  const template = resolveCardTemplate(card.templateId, customTemplates);
  const formatSpec =
    WEDDING_CARD_FORMATS.find((f) => f.id === card.formatId) || WEDDING_CARD_FORMATS[2];

  const isMulti = card.cardMode === 'multi-page' || card.formatId === 'multi-page';
  const bg = card.backgroundColor || template.backgroundColor;
  const secondaryBg = card.secondaryBgColor || template.secondaryBgColor;
  const primaryText = card.primaryTextColor || template.primaryTextColor;
  const secondaryText = card.secondaryTextColor || template.secondaryTextColor;
  const gold = card.accentGoldColor || template.accentGoldColor;
  const urlColor = card.websiteUrlTextColor || template.urlTextColor || primaryText;

  const isDarkTheme =
    bg.toLowerCase() === '#5b1a28' ||
    bg.toLowerCase() === '#13233a' ||
    bg.toLowerCase() === '#1a1417' ||
    bg.toLowerCase() === '#262626';

  const fontClass =
    card.fontStyle === 'modern-editorial'
      ? 'font-sans'
      : 'font-serif-luxury';

  const scaleMultiplier =
    card.fontSizeScale === 'small'
      ? 'text-[92%]'
      : card.fontSizeScale === 'large'
        ? 'text-[108%]'
        : 'text-[100%]';

  const qrPixelDim =
    card.qrCodeSize === 'small' ? 88 : card.qrCodeSize === 'large' ? 132 : 110;

  const qrSvgString = buildQrSvgMarkup(
    card.personalisedWebsiteUrl,
    '#1A1A1A',
    '#FFFFFF',
    gold
  );

  // Render template-specific SVG decorative top ornament
  const renderTopOrnament = () => {
    if (!card.showFloralIllustrations) return null;

    switch (card.ornamentStyle) {
      case 'royal-kalash':
      case 'festive-toran':
        return (
          <div className="flex flex-col items-center justify-center mb-2" aria-hidden="true">
            <svg className="w-40 h-9" viewBox="0 0 200 44" fill="none">
              <path d="M10 22H70M130 22H190" stroke={gold} strokeWidth="1.4" />
              <circle cx="75" cy="22" r="2.5" fill={gold} />
              <circle cx="125" cy="22" r="2.5" fill={gold} />
              <path
                d="M100 6C106 14 112 18 100 32C88 18 94 14 100 6Z"
                stroke={gold}
                strokeWidth="1.6"
                fill={gold}
                fillOpacity="0.18"
              />
              <path
                d="M100 28C110 18 118 20 120 26C113 31 105 30 100 28Z"
                stroke={gold}
                strokeWidth="1.3"
              />
              <path
                d="M100 28C90 18 82 20 80 26C87 31 95 30 100 28Z"
                stroke={gold}
                strokeWidth="1.3"
              />
            </svg>
          </div>
        );
      case 'palace-jharokha':
        return (
          <div className="flex flex-col items-center justify-center mb-2" aria-hidden="true">
            <svg className="w-48 h-11" viewBox="0 0 240 52" fill="none">
              <path
                d="M20 46H220M40 46V28C40 18 55 12 65 20V46M175 46V20C185 12 200 18 200 28V46M85 46V22C85 10 120 2 120 2C120 2 155 10 155 22V46"
                stroke={gold}
                strokeWidth="1.6"
              />
              <circle cx="120" cy="18" r="4" fill={gold} />
            </svg>
          </div>
        );
      case 'celestial-mandala':
        return (
          <div className="flex items-center justify-center mb-2" aria-hidden="true">
            <svg className="w-36 h-10" viewBox="0 0 180 46" fill="none">
              <circle cx="90" cy="23" r="16" stroke={gold} strokeWidth="1.3" strokeDasharray="3 3" />
              <circle cx="90" cy="23" r="9" stroke={gold} strokeWidth="1.4" />
              <circle cx="90" cy="23" r="3" fill={gold} />
              <path d="M18 23H66M114 23H162" stroke={gold} strokeWidth="1.2" />
            </svg>
          </div>
        );
      case 'floral-garland':
      case 'pastel-blossom':
      case 'botanical-vine':
        return (
          <div className="flex items-center justify-center mb-2" aria-hidden="true">
            <svg className="w-44 h-9" viewBox="0 0 220 42" fill="none">
              <path
                d="M20 24C50 10 80 32 110 20C140 8 170 30 200 18"
                stroke={gold}
                strokeWidth="1.5"
              />
              <circle cx="65" cy="19" r="3.5" fill={gold} />
              <circle cx="110" cy="20" r="4.5" fill={gold} />
              <circle cx="155" cy="21" r="3.5" fill={gold} />
            </svg>
          </div>
        );
      default:
        return (
          <div className="flex items-center justify-center gap-3 mb-2" aria-hidden="true">
            <span className="h-[1px] w-14" style={{ backgroundColor: gold }} />
            <span className="w-2 h-2 rotate-45 inline-block" style={{ backgroundColor: gold }} />
            <span className="h-[1px] w-14" style={{ backgroundColor: gold }} />
          </div>
        );
    }
  };

  // Distinct border geometry classes & styles
  const getBorderContainerStyle = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      borderColor: gold,
      backgroundColor: `${secondaryBg}70`,
    };
    switch (card.borderStyle) {
      case 'mughlai-arch':
        return {
          ...base,
          borderWidth: '2.5px',
          borderStyle: 'double',
          borderTopLeftRadius: '90px',
          borderTopRightRadius: '90px',
          borderBottomLeftRadius: '18px',
          borderBottomRightRadius: '18px',
        };
      case 'floral-corner':
      case 'scalloped-pastel':
        return {
          ...base,
          borderWidth: '2px',
          borderStyle: 'solid',
          borderRadius: '32px',
        };
      case 'traditional-festive':
      case 'palace-pillars':
        return {
          ...base,
          borderWidth: '3px',
          borderStyle: 'solid',
          borderRadius: '14px',
          boxShadow: `inset 0 0 0 6px ${bg}, inset 0 0 0 7.5px ${gold}`,
        };
      case 'double-hairline':
      case 'champagne-bevel':
        return {
          ...base,
          borderWidth: '1.5px',
          borderStyle: 'solid',
          borderRadius: '16px',
          boxShadow: `inset 0 0 0 5px ${bg}, inset 0 0 0 6px ${gold}`,
        };
      default:
        return {
          ...base,
          borderWidth: '1.5px',
          borderStyle: 'solid',
          borderRadius: '16px',
        };
    }
  };

  const alignClass =
    card.sectionAlignment === 'left'
      ? 'text-left items-start'
      : 'text-center items-center';

  const renderShagunAndQrSection = () => {
    if (!card.shagunSectionEnabled) return null;

    return (
      <div
        className="w-full rounded-xl p-3.5 sm:p-4 border transition-all space-y-2.5"
        style={{
          backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.78)',
          borderColor: gold,
        }}
      >
        <div
          className={`${fontClass} font-bold text-base sm:text-lg tracking-wide`}
          style={{ color: primaryText }}
        >
          {card.shagunSectionTitle || 'Your Blessings, Our Dreams'}
        </div>

        {card.shagunRequestMessage && (
          <p
            className="text-xs sm:text-[13px] leading-relaxed max-w-md mx-auto"
            style={{
              color: secondaryText,
              fontFamily: '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif',
            }}
          >
            {card.shagunRequestMessage}
          </p>
        )}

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
                className="p-2 rounded-xl bg-white shadow-xs inline-flex items-center justify-center"
                style={{
                  border: `1.5px solid ${gold}`,
                  width: qrPixelDim,
                  height: qrPixelDim,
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
                className="text-[11px] sm:text-xs font-semibold tracking-wide"
                style={{ color: primaryText }}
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
                className="font-mono text-[11px] sm:text-xs font-bold underline underline-offset-4 break-all px-2.5 py-1 rounded-md transition-opacity hover:opacity-85"
                style={{
                  color: urlColor,
                  backgroundColor: isDarkTheme ? 'rgba(0,0,0,0.28)' : 'rgba(250,247,242,0.9)',
                }}
              >
                {card.personalisedWebsiteUrl}
              </a>
            )}

            {isInteractiveWebCard && (
              <div className="pt-1.5">
                <a
                  href={card.personalisedWebsiteUrl}
                  onClick={(e) => {
                    if (onVisitWeddingWebsite) {
                      e.preventDefault();
                      onVisitWeddingWebsite(card.weddingSlug);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold shadow-xs transition-transform active:scale-98 cursor-pointer"
                  style={{
                    backgroundColor: isDarkTheme ? gold : '#782F40',
                    color: isDarkTheme ? '#1A1417' : '#FAF7F2',
                  }}
                >
                  <span>Explore Our Wedding Wishlist →</span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderEventsBlock = (fullPageMode = false) => {
    if (!card.showEventsSection || card.events.length === 0) return null;
    const list = fullPageMode ? card.events : card.events.slice(0, 3);

    return (
      <div className="w-full space-y-2">
        <div
          className="text-[11px] uppercase tracking-[0.16em] font-semibold"
          style={{ color: gold }}
        >
          {fullPageMode ? 'Complete Ceremony Itinerary' : 'Wedding Ceremonies & Celebrations'}
        </div>
        <div
          className={`grid gap-2 ${
            card.formatId === 'landscape' || list.length >= 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1'
          }`}
        >
          {list.map((ev) => (
            <div
              key={ev.id}
              className="p-2.5 rounded-lg border text-left space-y-0.5"
              style={{
                borderColor: `${gold}55`,
                backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.55)',
              }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`${fontClass} font-bold text-xs sm:text-sm`}
                  style={{ color: primaryText }}
                >
                  {ev.eventName}
                </span>
                <span className="text-[10px] font-medium opacity-80" style={{ color: gold }}>
                  {ev.category}
                </span>
              </div>
              <div className="text-[11px] font-medium" style={{ color: secondaryText }}>
                {[ev.date, ev.time].filter(Boolean).join(' · ')}
              </div>
              {ev.venue && (
                <div className="text-[10px] opacity-85" style={{ color: secondaryText }}>
                  {ev.venue}
                </div>
              )}
              {ev.dressCode && (
                <div className="text-[10px] italic" style={{ color: gold }}>
                  Dress Code: {ev.dressCode}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Multi-Page Navigation Pills when Multi-Page mode is active */}
      {isMulti && !compactThumbnailMode && (
        <div className="mb-3 flex items-center gap-1.5 p-1 rounded-xl bg-white border border-[#E4D5C3] shadow-2xs">
          {[
            { idx: 0, label: 'Page 1: Main Invitation' },
            { idx: 1, label: 'Page 2: Ceremonies' },
            { idx: 2, label: 'Page 3: Shagun & QR' },
          ].map((p) => (
            <button
              key={p.idx}
              type="button"
              onClick={() => onPageChange && onPageChange(p.idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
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

      {/* Main Wedding Card Surface */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl shadow-md transition-all p-3.5 sm:p-5 flex flex-col justify-between ${scaleMultiplier}`}
        style={{
          backgroundColor: bg,
          color: primaryText,
          minHeight: compactThumbnailMode
            ? 280
            : card.formatId === 'landscape'
              ? 460
              : card.formatId === 'square'
                ? 540
                : 680,
        }}
      >
        <div
          className={`w-full h-full flex-1 p-4 sm:p-6 flex flex-col justify-between gap-4 ${alignClass}`}
          style={getBorderContainerStyle()}
        >
          {/* Top Section: Ornament + Auspicious Invocation */}
          <div className={`w-full space-y-1.5 flex flex-col ${alignClass}`}>
            {renderTopOrnament()}
            {card.auspiciousInvocation && (
              <div
                className="text-[11px] sm:text-xs font-semibold tracking-wider"
                style={{
                  color: gold,
                  fontFamily: '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif',
                }}
              >
                {card.auspiciousInvocation}
              </div>
            )}
          </div>

          {/* Center Content depending on Single-Page vs Multi-Page active page */}
          {(!isMulti || activePageIndex === 0) && (
            <div className={`w-full space-y-3.5 flex flex-col ${alignClass}`}>
              {/* Parents & Family Names */}
              {(card.partnerOneParents || card.partnerTwoParents) && (
                <div
                  className="text-[11px] sm:text-xs font-medium leading-snug"
                  style={{ color: secondaryText }}
                >
                  {[card.partnerOneParents, card.partnerTwoParents].filter(Boolean).join('  &  ')}
                </div>
              )}

              {card.familyHostLine && (
                <p
                  className={`${fontClass} italic text-xs sm:text-sm max-w-md leading-relaxed`}
                  style={{ color: secondaryText }}
                >
                  {card.familyHostLine}
                </p>
              )}

              {/* Couple Photograph Medallion */}
              {card.showCouplePhoto && card.couplePhotoUrl && (
                <div className="py-1">
                  <div
                    className={`w-20 h-20 sm:w-24 sm:h-24 overflow-hidden shadow-xs ${
                      template.layoutVariant === 'floral-crest-oval'
                        ? 'rounded-[45%]'
                        : template.layoutVariant === 'modern-asymmetric'
                          ? 'rounded-xl'
                          : 'rounded-full'
                    }`}
                    style={{
                      border: `2.5px solid ${gold}`,
                    }}
                  >
                    <img
                      src={card.couplePhotoUrl}
                      alt={card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              )}

              {/* Couple Names */}
              <h2
                className={`${fontClass} text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-tight`}
                style={{
                  color: primaryText,
                  fontFamily: '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif',
                }}
              >
                {card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`}
              </h2>

              {/* Invitation Wording */}
              {card.invitationWording && (
                <p
                  className={`${fontClass} italic text-xs sm:text-sm max-w-md leading-relaxed`}
                  style={{ color: secondaryText }}
                >
                  “{card.invitationWording}”
                </p>
              )}

              {/* Wedding Date, Time & Venue */}
              <div
                className="px-4 py-2.5 rounded-xl border space-y-0.5"
                style={{
                  borderColor: `${gold}66`,
                  backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.6)',
                }}
              >
                <div
                  className={`${fontClass} font-bold text-sm sm:text-base`}
                  style={{ color: primaryText }}
                >
                  {[card.weddingDate, card.weddingTime].filter(Boolean).join('  ·  ')}
                </div>
                {(card.weddingVenue || card.city) && (
                  <div className="text-xs font-medium" style={{ color: secondaryText }}>
                    {[card.weddingVenue, card.city].filter(Boolean).join(', ')}
                  </div>
                )}
              </div>

              {/* Single-Page Ordering of Shagun & Events */}
              {!isMulti && card.shagunSectionPlacement === 'above-events' && renderShagunAndQrSection()}
              {!isMulti && renderEventsBlock(false)}
              {!isMulti && card.shagunSectionPlacement !== 'above-events' && renderShagunAndQrSection()}
            </div>
          )}

          {/* Multi-Page Page 2: Dedicated Ceremonies & Events */}
          {isMulti && activePageIndex === 1 && (
            <div className="w-full my-auto py-4 space-y-4">
              <h3 className={`${fontClass} text-2xl sm:text-3xl font-bold`} style={{ color: primaryText }}>
                {card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`}
              </h3>
              {renderEventsBlock(true)}
            </div>
          )}

          {/* Multi-Page Page 3: Dedicated Polite Shagun Request & Scannable QR Code */}
          {isMulti && activePageIndex === 2 && (
            <div className="w-full my-auto py-4 space-y-4">
              <h3 className={`${fontClass} text-2xl sm:text-3xl font-bold`} style={{ color: primaryText }}>
                {card.coupleNamesDisplay || `${card.partnerOneName} & ${card.partnerTwoName}`}
              </h3>
              {renderShagunAndQrSection()}
            </div>
          )}

          {/* Subtle ShagunShri Footer Branding (Requirement 14) */}
          <div
            className="w-full pt-2.5 border-t flex items-center justify-center gap-2 text-center"
            style={{ borderColor: `${gold}40` }}
          >
            <ShagunShriSimplifiedIcon
              variant={isDarkTheme ? 'dark' : 'dark'}
              className="w-5 h-5 shrink-0 rounded-full"
            />
            <span
              className="font-serif-luxury font-semibold text-xs tracking-tight"
              style={{ color: isDarkTheme ? '#FAF7F2' : '#782F40' }}
            >
              ShagunShri
            </span>
            <span aria-hidden="true" style={{ color: gold }}>
              ·
            </span>
            <span
              className="font-serif-luxury font-semibold italic text-xs tracking-wide"
              style={{ color: isDarkTheme ? '#E4D5C3' : '#9C6A2C' }}
            >
              Shagun se sapno tak...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
