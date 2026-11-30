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
      ? 'rgba(255, 255, 255, 0.08)'
      : `${primaryColor}12`;

    return (
      <button
        ref={ref}
        type="button"
        data-section-tile={sectionId}
        onClick={onClick}
        className={`group w-full h-full min-h-[136px] md:min-h-[168px] p-4 sm:p-6 rounded-2xl border flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 ${
          animationsEnabled
            ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]'
            : ''
        } ${className}`}
        style={{
          ...cardVariantStyle,
          borderColor: highlight ? accentColor : borderColor,
          outlineColor: primaryReadable,
        }}
      >
        <div
          className="w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
          style={{
            backgroundColor: iconBackdrop,
            color: iconForeground,
          }}
        >
          {renderWebsiteSectionTileIcon(iconId, 'w-8 h-8 md:w-10 md:h-10')}
        </div>

        <div className="space-y-1 max-w-full">
          <div
            className={`${headingFontClass} text-base sm:text-xl font-bold leading-snug tracking-tight`}
          >
            {title}
          </div>
          {description && (
            <p className="text-[11px] sm:text-xs opacity-75 line-clamp-2 leading-relaxed max-w-[26ch] mx-auto">
              {description}
            </p>
          )}
        </div>

        <div
          className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-80 group-hover:opacity-100 mt-0.5"
          style={{ color: iconForeground }}
        >
          <span>{openLabel}</span>
          <ArrowRight
            className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </button>
    );
  }
);

CelebrationSectionTile.displayName = 'CelebrationSectionTile';
