import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  Gift,
  HeartHandshake,
  Images,
  MailCheck,
  MapPin,
  MessageSquareHeart,
  QrCode,
  Sparkles,
  Star,
} from 'lucide-react';
import type { WebsiteSectionId, WebsiteTileIconId } from '../data/shagunlyData';
import {
  getRelativeContrastRatio,
  sanitizeTileIconId,
} from '../utils/websiteStudioEngine';

export function renderWebsiteSectionTileIcon(
  iconId: WebsiteTileIconId | undefined,
  className = 'w-8 h-8 md:w-10 md:h-10'
): React.ReactNode {
  switch (sanitizeTileIconId(iconId, 'sparkles')) {
    case 'calendar':
      return <Calendar className={className} aria-hidden="true" />;
    case 'map-pin':
      return <MapPin className={className} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'images':
      return <Images className={className} aria-hidden="true" />;
    case 'mail-check':
      return <MailCheck className={className} aria-hidden="true" />;
    case 'message-heart':
      return <MessageSquareHeart className={className} aria-hidden="true" />;
    case 'camera':
      return <Camera className={className} aria-hidden="true" />;
    case 'qr-code':
      return <QrCode className={className} aria-hidden="true" />;
    case 'heart-handshake':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'gift':
      return <Gift className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'sparkles':
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export interface CelebrationSectionTileProps {
  sectionId: WebsiteSectionId;
  iconId?: WebsiteTileIconId;
  title: string;
  description?: string;
  openLabel?: string;
  primaryColor: string;
  accentColor: string;
  surfaceBg: string;
  borderColor: string;
  isDarkTheme?: boolean;
  headingFontClass: string;
  cardVariantStyle: React.CSSProperties;
  animationsEnabled?: boolean;
  highlight?: boolean;
  className?: string;
  onClick: () => void;
}

export const CelebrationSectionTile = React.forwardRef<
  HTMLButtonElement,
  CelebrationSectionTileProps
>(
  (
    {
      sectionId,
      iconId,
      title,
      description,
      openLabel = 'Open',
      primaryColor,
      accentColor,
      surfaceBg,
      borderColor,
      isDarkTheme = false,
      headingFontClass,
      cardVariantStyle,
      animationsEnabled = true,
      highlight = false,
      className = '',
      onClick,
    },
    ref
  ) => {
    const primaryReadable =
      getRelativeContrastRatio(surfaceBg || '#FFFFFF', primaryColor) >= 3.2
        ? primaryColor
        : accentColor;
    const iconForeground = isDarkTheme ? accentColor : primaryReadable;
    const iconBackdrop = isDarkTheme
      ? 'rgba(255, 255, 255, 0.09)'
      : `${primaryColor}12`;

    return (
      <button
        ref={ref}
        type="button"
        data-section-tile={sectionId}
        onClick={onClick}
        className={`group relative overflow-hidden w-full h-full min-h-[128px] sm:min-h-[144px] md:min-h-[176px] p-3 min-[375px]:p-4 sm:p-6 rounded-2xl border flex flex-col items-center justify-center text-center gap-2 sm:gap-2.5 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 ${
          animationsEnabled
            ? 'shagun-liquid-sheen-target transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_-14px_rgba(32,20,16,0.22)] active:scale-[0.99]'
            : ''
        } ${className}`}
        style={{
          ...cardVariantStyle,
          borderColor: highlight ? accentColor : borderColor,
          outlineColor: primaryReadable,
        }}
      >
        {/* Subtle Liquid Radial Glow on Tile Hover */}
        {animationsEnabled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl opacity-0 group-hover:opacity-25 transition-opacity duration-500"
            style={{
              background: `radial-gradient(circle, ${accentColor}, ${primaryColor})`,
            }}
          />
        )}

        {/* Icon Carrier */}
        <div className="relative flex items-center justify-center">
          <div
            className="relative z-10 w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105"
            style={{
              backgroundColor: iconBackdrop,
              color: iconForeground,
              boxShadow: `inset 0 0 0 1px ${accentColor}30`,
            }}
          >
            {renderWebsiteSectionTileIcon(iconId, 'w-6 h-6 sm:w-8 sm:h-8 md:w-9 md:h-9')}
          </div>
        </div>

        <div className="relative z-10 space-y-1 max-w-full min-w-0">
          <div
            className={`${headingFontClass} text-sm min-[375px]:text-base sm:text-xl font-bold leading-snug tracking-tight break-words`}
          >
            {title}
          </div>
          {description && (
            <p className="text-[11px] sm:text-xs opacity-75 line-clamp-2 leading-relaxed max-w-[26ch] mx-auto break-words">
              {description}
            </p>
          )}
        </div>

        <div
          className="relative z-10 inline-flex items-center gap-1 text-[11px] font-semibold opacity-80 group-hover:opacity-100 mt-0.5"
          style={{ color: iconForeground }}
        >
          <span>{openLabel}</span>
          <ArrowRight
            className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </div>
      </button>
    );
  }
);

CelebrationSectionTile.displayName = 'CelebrationSectionTile';
