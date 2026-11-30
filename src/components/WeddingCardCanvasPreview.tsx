import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, MapPin } from 'lucide-react';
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
import type { ManagedCelebrationGuest } from '../data/membershipArchitecture';
import { buildQrSvgMarkup } from '../utils/qrCodeGenerator';
import { formatDisplayWeddingUrl } from '../utils/slugEngine';
import { ShagunShriSimplifiedIcon } from './ShagunShriLogo';
import {
  INVITATION_ANIMATION_CATALOG,
  INVITATION_MUSIC_TRACKS,
  normalizeCardLayers,
  normalizeCardMultiPages,
  resolveInvitationQrPayload,
  containsDevanagariText,
} from '../utils/advancedInvitationEngine';

export interface WeddingCardCanvasPreviewProps {
  card: SavedWeddingCard;
  customTemplates?: WeddingCardTemplateSpec[];
  activePageIndex?: number;
  onPageChange?: (pageIndex: number) => void;
  isInteractiveWebCard?: boolean;
  onVisitWeddingWebsite?: (weddingSlug: string) => void;
  compactThumbnailMode?: boolean;
  allowBrandingRemoval?: boolean;
  disableAnimations?: boolean;
  videoPreviewActive?: boolean;
  maxMultiPages?: number;
  guestForQr?: ManagedCelebrationGuest | null;
  hideVenuePrivacy?: boolean;
}

function isDarkCanvasColor(bg: string): boolean {
  const clean = (bg || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{3,6}$/.test(clean)) return false;
  const norm =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const r = parseInt(norm.slice(0, 2), 16) / 255;
  const g = parseInt(norm.slice(2, 4), 16) / 255;
  const b = parseInt(norm.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.36;
}

export const WeddingCardCanvasPreview: React.FC<WeddingCardCanvasPreviewProps> = ({
  card,
  customTemplates,
  activePageIndex = 0,
  onPageChange,
  isInteractiveWebCard = false,
  onVisitWeddingWebsite,
  compactThumbnailMode = false,
  allowBrandingRemoval = false,
  disableAnimations = false,
  videoPreviewActive = false,
  maxMultiPages = 8,
  guestForQr = null,
  hideVenuePrivacy = false,
}) => {
  const [imgLoadFailed, setImgLoadFailed] = useState(false);
  const [stickerLoadFailed, setStickerLoadFailed] = useState(false);
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<number | null>(null);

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
  const multiPagesDeck = normalizeCardMultiPages(card, maxMultiPages);
  const cardLayers = normalizeCardLayers(card);
  const isLayerVisible = (type: string, fallback = true): boolean => {
    const found = cardLayers.find((l) => l.type === type);
    return found ? found.visible : fallback;
  };
  const customTextLayers = cardLayers.filter((l) => l.type === 'custom_text' && l.visible && l.customText);

  const bg = card.backgroundColor || template.backgroundColor;
  const secondaryBg = card.secondaryBgColor || template.secondaryBgColor;
  const primaryText = card.primaryTextColor || template.primaryTextColor;
  const secondaryText = card.secondaryTextColor || template.secondaryTextColor;
  const gold = card.accentGoldColor || template.accentGoldColor;

  const isDarkTheme = isDarkCanvasColor(bg);
  const hasHindiCopy = containsDevanagariText(
    `${resolvedDisplayNames} ${card.invitationWording} ${card.shagunRequestMessage} ${card.auspiciousInvocation}`
  );

  const headingFontStyle: React.CSSProperties = {
    fontFamily:
      card.fontStyle === 'modern-editorial'
        ? '"Poppins", "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif'
        : card.fontStyle === 'devanagari-classic'
          ? '"Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif'
          : '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif',
    lineHeight: hasHindiCopy ? 1.38 : undefined,
  };

  const bodyFontStyle: React.CSSProperties = {
    fontFamily: '"Poppins", "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif',
    lineHeight: hasHindiCopy ? 1.5 : undefined,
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

  // Validate and resolve QR target payload (Website / Guest RSVP / Venue Map)
  const resolvedQr = resolveInvitationQrPayload({
    card,
    guest: guestForQr,
    hideVenuePrivacy,
  });
  const qrSvgString = buildQrSvgMarkup(
    resolvedQr.resolvedUrl,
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

  // Animation class resolution
  const activeAnimEnabled =
    !compactThumbnailMode &&
    !disableAnimations &&
    Boolean(card.animationConfig?.enabled) &&
    !card.animationConfig?.reducedMotionFallback;
  const activeAnimSpec = activeAnimEnabled
    ? INVITATION_ANIMATION_CATALOG.find(
        (a) => a.id === (card.animationConfig?.effectId || 'soft-fade')
      ) || INVITATION_ANIMATION_CATALOG[0]
    : null;
  const showRoyalCurtainOverlay =
    activeAnimEnabled && card.animationConfig?.effectId === 'royal-curtain';
  const showLiquidAuraLayer =
    activeAnimEnabled &&
    (card.animationConfig?.effectId === 'liquid-aura' ||
      card.animationConfig?.effectId === 'liquid-silk' ||
      card.animationConfig?.effectId === 'liquid-gold-shimmer');

  // Interactive Video Preview Timer (advances scenes automatically while playing)
  useEffect(() => {
    if (!videoPreviewActive || !isPlayingVideo || multiPagesDeck.length <= 1) return;
    const durMs = Math.max(2000, (card.videoPreviewConfig?.sceneDurationSec || 4) * 1000);
    const timer = window.setInterval(() => {
      if (!onPageChange) return;
      const next = activePageIndex + 1;
      if (next >= multiPagesDeck.length) {
        if (card.videoPreviewConfig?.loopPreview !== false) {
          onPageChange(0);
        } else {
          setIsPlayingVideo(false);
        }
      } else {
        onPageChange(next);
      }
    }, durMs);
    return () => window.clearInterval(timer);
  }, [
    videoPreviewActive,
    isPlayingVideo,
    activePageIndex,
    multiPagesDeck.length,
    card.videoPreviewConfig?.sceneDurationSec,
    card.videoPreviewConfig?.loopPreview,
    onPageChange,
  ]);

  // Opt-in gentle Web Audio ambient chime (strictly user-initiated, never autoplays)
  const stopAudioPreview = () => {
    if (audioTimerRef.current !== null) {
      window.clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMusicPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopAudioPreview();
    };
  }, []);

  const toggleMusicPreview = () => {
    if (musicPlaying) {
      stopAudioPreview();
      return;
    }
    const trackId = card.videoPreviewConfig?.musicTrackId || 'shehnai-dawn';
    const track = INVITATION_MUSIC_TRACKS.find((t) => t.id === trackId);
    if (!track || track.frequencyPatternHz.length === 0 || typeof window === 'undefined') {
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      let step = 0;
      const playChime = () => {
        if (!audioCtxRef.current) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = track.frequencyPatternHz[step % track.frequencyPatternHz.length];
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.45);
        step += 1;
      };
      playChime();
      audioTimerRef.current = window.setInterval(playChime, 1600);
      setMusicPlaying(true);
    } catch {
      setMusicPlaying(false);
    }
  };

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

  const safeActivePageIdx = Math.min(activePageIndex, Math.max(0, multiPagesDeck.length - 1));
  const currentDeckPage = isMulti ? multiPagesDeck[safeActivePageIdx] : undefined;

  return (
    <div
      className="w-full flex flex-col items-center"
      data-disable-animations={disableAnimations ? 'true' : undefined}
    >
      {/* Interactive Video Preview Controls when Video Preview Mode is Active */}
      {videoPreviewActive && !compactThumbnailMode && (
        <div className="mb-3 w-full max-w-[480px] p-2.5 rounded-xl bg-white border border-[#E4D5C3] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlayingVideo((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              {isPlayingVideo ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlayingVideo ? 'Pause Reel' : 'Play Video Preview'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAnimReplayKey((k) => k + 1);
                if (onPageChange) onPageChange(0);
                setIsPlayingVideo(true);
              }}
              className="p-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[#262626] cursor-pointer"
              title="Restart Motion Preview"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            {card.videoPreviewConfig?.musicTrackId &&
              card.videoPreviewConfig.musicTrackId !== 'none' && (
                <button
                  type="button"
                  onClick={toggleMusicPreview}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  {musicPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{musicPlaying ? 'Mute Audio' : 'Play Audio'}</span>
                </button>
              )}
          </div>
          <span className="text-[10px] text-[#9C6A2C] font-medium">
            Web Reel Preview · MP4 Export Planned
          </span>
        </div>
      )}

      {/* Multi-Page Navigation Tabs (3 to 8 Pages) */}
      {(isMulti || videoPreviewActive) && !compactThumbnailMode && (
        <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-xl bg-white border border-[#E4D5C3]">
          {multiPagesDeck.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPageChange && onPageChange(idx)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                safeActivePageIdx === idx
                  ? 'bg-[#782F40] text-[#FAF7F2]'
                  : 'text-[#262626]/75 hover:text-[#782F40]'
              }`}
            >
              {idx + 1}. {p.title.length > 22 ? `${p.title.slice(0, 20)}…` : p.title}
            </button>
          ))}
        </div>
      )}

      {/* Main Wedding Card Surface — Content-Aware Spacing & Architectural Filigree */}
      <div
        key={`${animReplayKey}-${safeActivePageIdx}-${activeAnimSpec?.id || 'static'}`}
        className={`relative w-full overflow-hidden rounded-2xl shadow-[0_22px_50px_-16px_rgba(24,14,18,0.28)] transition-all p-3 sm:p-4 flex flex-col ${scaleClass} ${
          activeAnimSpec ? activeAnimSpec.cssClass : ''
        }`}
        style={{
          backgroundColor: currentDeckPage?.backgroundColorOverride || bg,
          backgroundImage: `radial-gradient(circle at 18% 12%, ${gold}1C 0%, transparent 48%), radial-gradient(circle at 86% 88%, ${gold}18 0%, transparent 50%)`,
          color: primaryText,
          aspectRatio: compactThumbnailMode ? undefined : formatSpec.aspectRatioCss,
          maxWidth: card.formatId === 'landscape' ? 760 : 480,
        }}
      >
        {/* Subtle Morphing Liquid Silk Aura Layer when Liquid Animation Active */}
        {showLiquidAuraLayer && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden z-0"
          >
            <div
              className="shagun-liquid-blob-a absolute -top-14 -right-14 w-56 h-56 blur-2xl opacity-35"
              style={{
                background: `radial-gradient(circle, ${gold}55 0%, transparent 72%)`,
              }}
            />
            <div
              className="shagun-liquid-blob-b absolute -bottom-16 -left-12 w-52 h-52 blur-2xl opacity-30"
              style={{
                background: `radial-gradient(circle, ${gold}44 0%, transparent 72%)`,
              }}
            />
          </div>
        )}

        {/* Optional Royal Curtain Twin Doors Reveal */}
        {showRoyalCurtainOverlay && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 shagun-anim-royal-curtain-left"
              style={{
                background: `linear-gradient(90deg, ${secondaryBg}, ${bg})`,
                borderRight: `2px solid ${gold}`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 shagun-anim-royal-curtain-right"
              style={{
                background: `linear-gradient(270deg, ${secondaryBg}, ${bg})`,
                borderLeft: `2px solid ${gold}`,
              }}
            />
          </>
        )}

        <div
          className={`relative z-10 w-full flex-1 px-4 py-4 sm:px-5 sm:py-5 flex flex-col justify-evenly gap-3 ${alignClass}`}
          style={getInnerFrameStyle()}
        >
          {/* Architectural Gold Corner Filigree Flourishes */}
          {!compactThumbnailMode && (
            <>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 w-7 h-7 opacity-70"
                viewBox="0 0 32 32"
                fill="none"
              >
                <path d="M2 16V4a2 2 0 0 1 2-2h12" stroke={gold} strokeWidth="1.5" />
                <path d="M2 10c4 0 8-4 8-8" stroke={gold} strokeWidth="1.1" />
                <circle cx="5.5" cy="5.5" r="1.4" fill={gold} />
              </svg>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 w-7 h-7 opacity-70 -scale-x-100"
                viewBox="0 0 32 32"
                fill="none"
              >
                <path d="M2 16V4a2 2 0 0 1 2-2h12" stroke={gold} strokeWidth="1.5" />
                <path d="M2 10c4 0 8-4 8-8" stroke={gold} strokeWidth="1.1" />
                <circle cx="5.5" cy="5.5" r="1.4" fill={gold} />
              </svg>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 w-7 h-7 opacity-70 -scale-y-100"
                viewBox="0 0 32 32"
                fill="none"
              >
                <path d="M2 16V4a2 2 0 0 1 2-2h12" stroke={gold} strokeWidth="1.5" />
                <path d="M2 10c4 0 8-4 8-8" stroke={gold} strokeWidth="1.1" />
                <circle cx="5.5" cy="5.5" r="1.4" fill={gold} />
              </svg>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 w-7 h-7 opacity-70 scale-[-1]"
                viewBox="0 0 32 32"
                fill="none"
              >
                <path d="M2 16V4a2 2 0 0 1 2-2h12" stroke={gold} strokeWidth="1.5" />
                <path d="M2 10c4 0 8-4 8-8" stroke={gold} strokeWidth="1.1" />
                <circle cx="5.5" cy="5.5" r="1.4" fill={gold} />
              </svg>
            </>
          )}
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
          {(!isMulti || safeActivePageIdx === 0) && (
            <div className={`w-full space-y-3 flex flex-col ${alignClass}`}>
              {/* SECTION B — COUPLE INTRODUCTION */}
              <div className={`w-full space-y-1.5 flex flex-col ${alignClass}`}>
                {/* Designated Couple Photograph or Sticker with Double Gold Border */}
                {isLayerVisible('couple_photo', true) && hasValidCouplePhoto && (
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

                {card.customStickerUrl && !stickerLoadFailed && (
                  <div className="py-0.5">
                    <img
                      src={card.customStickerUrl}
                      alt="Ceremonial crest motif"
                      className="w-12 h-12 rounded-lg object-cover border"
                      style={{ borderColor: gold }}
                      referrerPolicy="no-referrer"
                      onError={() => setStickerLoadFailed(true)}
                    />
                  </div>
                )}

                {/* Honoree Name(s) in Large Elegant Serif Typography */}
                {isLayerVisible('couple_names', true) && (
                  <h2
                    style={{
                      ...headingFontStyle,
                      color: primaryText,
                    }}
                    className="text-3xl sm:text-4xl font-bold tracking-tight leading-none text-balance pt-0.5"
                  >
                    {resolvedDisplayNames}
                  </h2>
                )}

                {/* Decorative Divider Beneath Names */}
                {renderUnderNameDivider()}

                {/* Short Personalised Welcome Message */}
                {card.invitationWording && (
                  <p
                    style={{ ...headingFontStyle, color: secondaryText }}
                    className="italic text-xs sm:text-sm max-w-md leading-snug px-1 whitespace-pre-line"
                  >
                    {card.invitationWording}
                  </p>
                )}

                {/* Phase 8 Custom Text Overlay Layers */}
                {customTextLayers.map((layer) => (
                  <p
                    key={layer.id}
                    style={{
                      ...bodyFontStyle,
                      color: gold,
                      transform: `translate(${layer.offsetX}px, ${layer.offsetY}px)`,
                      textAlign: layer.alignment,
                    }}
                    className="text-xs font-semibold px-2 pt-0.5 w-full"
                  >
                    {layer.customText}
                  </p>
                ))}
              </div>

              {/* SECTION C — WEDDING DETAILS (With Calendar & Location Icons, Deduplicated City) */}
              {isLayerVisible('date_venue', true) && !card.thankYouCardConfig?.modeEnabled && (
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
              )}

              {/* SECTION D & SECTION E Ordering for Single-Page */}
              {!isMulti &&
                isLayerVisible('shagun_message', true) &&
                card.shagunSectionPlacement === 'above-events' &&
                renderSectionEShagunAndQr()}
              {!isMulti &&
                isLayerVisible('ceremonies', true) &&
                renderSectionDEvents(false)}
              {!isMulti &&
                isLayerVisible('shagun_message', true) &&
                card.shagunSectionPlacement !== 'above-events' &&
                renderSectionEShagunAndQr()}
            </div>
          )}

          {/* MULTI-PAGE DECK PAGES 2..8: INDIVIDUAL CEREMONY, SCHEDULE, SHAGUN & RSVP */}
          {isMulti && safeActivePageIdx >= 1 && currentDeckPage && (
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

              {currentDeckPage.kind === 'ceremony' && (
                <div
                  className="w-full rounded-xl border p-4 sm:p-5 text-center space-y-2.5"
                  style={{
                    borderColor: `${gold}88`,
                    backgroundColor: isDarkTheme
                      ? 'rgba(0,0,0,0.28)'
                      : 'rgba(255,255,255,0.82)',
                  }}
                >
                  <div className="flex items-center justify-center gap-2">
                    {renderCeremonyIcon(
                      'Custom event',
                      currentDeckPage.eventTitle || currentDeckPage.title
                    )}
                    <h4
                      style={{ ...headingFontStyle, color: primaryText }}
                      className="text-xl sm:text-2xl font-bold"
                    >
                      {formatCleanCeremonyTitle(
                        currentDeckPage.eventTitle || currentDeckPage.title
                      )}
                    </h4>
                  </div>

                  {(currentDeckPage.eventDate || currentDeckPage.eventTime || currentDeckPage.subtitle) && (
                    <div
                      style={{ ...bodyFontStyle, color: secondaryText }}
                      className="text-xs sm:text-sm font-semibold"
                    >
                      {[currentDeckPage.eventDate, currentDeckPage.eventTime]
                        .filter(Boolean)
                        .join(' · ') || currentDeckPage.subtitle}
                    </div>
                  )}

                  {currentDeckPage.eventVenue && !hideVenuePrivacy && (
                    <div
                      style={{ ...bodyFontStyle, color: secondaryText }}
                      className="text-xs flex items-center justify-center gap-1 opacity-90"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: gold }} />
                      <span>{currentDeckPage.eventVenue}</span>
                    </div>
                  )}

                  {currentDeckPage.dressCode && (
                    <div
                      style={{ ...bodyFontStyle, color: gold }}
                      className="text-xs font-semibold italic"
                    >
                      Attire: {currentDeckPage.dressCode}
                    </div>
                  )}

                  {currentDeckPage.bodyText && (
                    <p
                      style={{ ...bodyFontStyle, color: secondaryText }}
                      className="text-xs leading-relaxed pt-1 max-w-sm mx-auto"
                    >
                      {currentDeckPage.bodyText}
                    </p>
                  )}
                </div>
              )}

              {currentDeckPage.kind === 'schedule' && renderSectionDEvents(true)}

              {(currentDeckPage.kind === 'shagun_wishlist' ||
                currentDeckPage.kind === 'rsvp_directions' ||
                currentDeckPage.kind === 'custom') && (
                <div className="space-y-3">
                  {currentDeckPage.kind === 'rsvp_directions' && currentDeckPage.bodyText && (
                    <div
                      className="p-3.5 rounded-xl border text-center space-y-2"
                      style={{
                        borderColor: `${gold}66`,
                        backgroundColor: isDarkTheme
                          ? 'rgba(0,0,0,0.22)'
                          : 'rgba(255,255,255,0.75)',
                      }}
                    >
                      <div
                        style={{ ...headingFontStyle, color: primaryText }}
                        className="text-lg font-bold"
                      >
                        {currentDeckPage.title}
                      </div>
                      <p
                        style={{ ...bodyFontStyle, color: secondaryText }}
                        className="text-xs leading-relaxed"
                      >
                        {currentDeckPage.bodyText}
                      </p>
                    </div>
                  )}
                  {renderSectionEShagunAndQr()}
                </div>
              )}
            </div>
          )}

          {/* ===============================================================
              SECTION F — SHAGUNSHRI BRANDING (Respects Branding Removal Entitlement)
          =============================================================== */}
          {!(allowBrandingRemoval && card.hideShagunShriBranding) &&
            isLayerVisible('branding', true) && (
              <div
                className="w-full pt-2 border-t flex items-center justify-center gap-2 text-center"
                style={{ borderColor: `${gold}45` }}
              >
                <ShagunShriSimplifiedIcon
                  variant="dark"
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
            )}
        </div>
      </div>
    </div>
  );
};
