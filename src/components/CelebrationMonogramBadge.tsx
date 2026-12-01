import React, { useMemo } from 'react';
import type { HeaderIdentityMode, MonogramStyleId } from '../data/shagunlyData';
import { buildMonogramSvgMarkup } from '../utils/celebrationBrandingEngine';

interface CelebrationMonogramBadgeProps {
  mode: HeaderIdentityMode;
  initials: string;
  celebrationDisplayName: string;
  monogramStyle?: MonogramStyleId;
  customLogoUrl?: string;
  canUseCustomLogo?: boolean;
  primaryColor: string;
  accentColor: string;
  surfaceBg: string;
  textColor?: string;
  isDarkTheme?: boolean;
  headingFontClass?: string;
  size?: 'sm' | 'md' | 'lg';
  showSecondaryTitleWithMonogram?: boolean;
}

export const CelebrationMonogramBadge: React.FC<CelebrationMonogramBadgeProps> = ({
  mode,
  initials,
  celebrationDisplayName,
  monogramStyle = 'royal-crest',
  customLogoUrl,
  canUseCustomLogo = false,
  primaryColor,
  accentColor,
  surfaceBg,
  textColor,
  isDarkTheme = false,
  headingFontClass = 'font-serif-luxury',
  size = 'sm',
  showSecondaryTitleWithMonogram = true,
}) => {
  const pixelSize = size === 'lg' ? 56 : size === 'md' ? 42 : 34;

  const svgMarkup = useMemo(
    () =>
      buildMonogramSvgMarkup({
        initials,
        style: monogramStyle,
        primaryColor,
        accentColor,
        surfaceBg,
        isDarkTheme,
        size: pixelSize,
      }),
    [initials, monogramStyle, primaryColor, accentColor, surfaceBg, isDarkTheme, pixelSize]
  );

  if (mode === 'none') {
    return null;
  }

  if (mode === 'custom_logo' && canUseCustomLogo && customLogoUrl) {
    return (
      <span className="inline-flex items-center gap-2.5 min-w-0">
        <img
          src={customLogoUrl}
          alt={celebrationDisplayName}
          className={`${
            size === 'lg' ? 'h-12 max-w-[140px]' : size === 'md' ? 'h-10 max-w-[120px]' : 'h-8 max-w-[108px]'
          } w-auto object-contain rounded`}
        />
        {showSecondaryTitleWithMonogram && (
          <span
            className={`${headingFontClass} text-sm sm:text-base font-bold truncate`}
            style={{ color: textColor || primaryColor }}
          >
            {celebrationDisplayName}
          </span>
        )}
      </span>
    );
  }

  if (mode === 'celebration_name') {
    return (
      <span
        className={`${headingFontClass} ${
          size === 'lg' ? 'text-xl sm:text-2xl' : size === 'md' ? 'text-lg' : 'text-base sm:text-lg'
        } font-bold tracking-tight truncate`}
        style={{ color: isDarkTheme ? accentColor : primaryColor }}
      >
        {celebrationDisplayName}
      </span>
    );
  }

  if (mode === 'initials') {
    return (
      <span className="inline-flex items-center gap-2 min-w-0">
        <span
          className={`${headingFontClass} inline-flex items-center justify-center rounded-lg border px-2.5 py-1 font-bold tracking-wider ${
            size === 'lg' ? 'text-lg' : 'text-xs sm:text-sm'
          }`}
          style={{
            borderColor: accentColor,
            color: isDarkTheme ? accentColor : primaryColor,
            backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.06)' : `${primaryColor}0D`,
          }}
        >
          {initials}
        </span>
      </span>
    );
  }

  // Default: 'monogram' (also safe fallback if custom_logo has no URL or entitlement)
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <span
        className="shrink-0 inline-flex items-center justify-center"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
      {showSecondaryTitleWithMonogram && (
        <span
          className={`${headingFontClass} text-sm sm:text-base font-bold truncate`}
          style={{ color: isDarkTheme ? '#FAF7F2' : primaryColor }}
        >
          {celebrationDisplayName}
        </span>
      )}
    </span>
  );
};
