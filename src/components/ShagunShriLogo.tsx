import React from 'react';
import { BRAND_CONFIG } from '../config/brandConfig';

export type ShagunShriLogoVariant = 'transparent' | 'light' | 'dark';

interface ShagunShriCircularLogoProps {
  variant?: ShagunShriLogoVariant;
  className?: string;
}

/**
 * Full Premium Circular Logo for ShagunShri
 *
 * - Crisp golden circular border (#9C6A2C outer / #B89A5E inner accent) so it stands out against ivory
 * - Subtle auspicious lotus symbolism (No monogram, no heavy gradients)
 * - Brand name: ShagunShri (Cormorant Garamond, font-weight 600, #782F40)
 * - Official tagline: Shagun se sapno tak... (Cormorant Garamond, font-weight 600, italic, #9C6A2C)
 * - Supports 'transparent', 'light' (#FFFDF9 elevated medallion), and 'dark' (#782F40) background versions
 */
export const ShagunShriCircularLogo: React.FC<ShagunShriCircularLogoProps> = ({
  variant = 'light',
  className = 'w-32 h-32',
}) => {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';

  // Use warm porcelain (#FFFDF9) on 'light' variant so the circular seal separates cleanly from the #FAF7F2 page canvas
  const circleFill = isDark
    ? BRAND_CONFIG.colors.royalMaroon
    : isLight
      ? '#FFFDF9'
      : 'none';

  const outerBorderStroke = isDark
    ? BRAND_CONFIG.colors.mutedGold
    : BRAND_CONFIG.colors.taglineGold;

  const brandTextFill = isDark
    ? BRAND_CONFIG.colors.ivory
    : BRAND_CONFIG.colors.royalMaroon;

  const taglineTextFill = isDark
    ? BRAND_CONFIG.colors.champagne
    : BRAND_CONFIG.colors.taglineGold;

  const innerPetalFill = isDark
    ? BRAND_CONFIG.colors.royalMaroon
    : isLight
      ? '#FFFDF9'
      : 'none';

  const innerPetalStroke = isDark
    ? BRAND_CONFIG.colors.champagne
    : BRAND_CONFIG.colors.royalMaroon;

  const centerPetalFill = isDark
    ? BRAND_CONFIG.colors.mutedGold
    : BRAND_CONFIG.colors.royalMaroon;

  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${isLight ? 'drop-shadow-[0_2px_8px_rgba(120,47,64,0.09)]' : ''}`}
      role="img"
      aria-label={`${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`}
    >
      {/* Crisp Golden Circular Border */}
      <circle
        cx="120"
        cy="120"
        r="114"
        fill={circleFill}
        stroke={outerBorderStroke}
        strokeWidth="2.5"
      />
      <circle
        cx="120"
        cy="120"
        r="106"
        fill="none"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.1"
        strokeOpacity="0.85"
      />

      {/* Subtle Auspicious Lotus Symbolism */}
      <g transform="translate(120, 70)">
        <path
          d="M0 -28 C9 -14 11 -1 0 12 C-11 -1 -9 -14 0 -28 Z"
          fill={centerPetalFill}
          stroke={isDark ? BRAND_CONFIG.colors.ivory : BRAND_CONFIG.colors.mutedGold}
          strokeWidth="1.25"
        />
        <path
          d="M-2 10 C-16 3 -22 -9 -15 -22 C-6 -14 -3 -3 -2 10 Z"
          fill={innerPetalFill}
          stroke={innerPetalStroke}
          strokeWidth="1.5"
        />
        <path
          d="M2 10 C16 3 22 -9 15 -22 C6 -14 3 -3 2 10 Z"
          fill={innerPetalFill}
          stroke={innerPetalStroke}
          strokeWidth="1.5"
        />
        <path
          d="M-6 11 C-22 10 -31 1 -28 -11 C-18 -8 -11 0 -6 11 Z"
          stroke={outerBorderStroke}
          strokeWidth="1.4"
          fill="none"
        />
        <path
          d="M6 11 C22 10 31 1 28 -11 C18 -8 11 0 6 11 Z"
          stroke={outerBorderStroke}
          strokeWidth="1.4"
          fill="none"
        />
        <line
          x1="-22"
          y1="16"
          x2="22"
          y2="16"
          stroke={outerBorderStroke}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <circle
          cx="0"
          cy="16"
          r="2.2"
          fill={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
        />
      </g>

      {/* Brand Name: ShagunShri (Cormorant Garamond, weight 600) */}
      <text
        x="120"
        y="131"
        textAnchor="middle"
        fill={brandTextFill}
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontWeight="600"
        fontSize="34"
        letterSpacing="0.6"
      >
        {BRAND_CONFIG.name}
      </text>

      {/* Luxury Golden Divider Accent */}
      <line
        x1="72"
        y1="146"
        x2="168"
        y2="146"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.15"
        strokeOpacity="0.9"
      />
      <circle
        cx="120"
        cy="146"
        r="2"
        fill={outerBorderStroke}
      />

      {/* Official Tagline: Shagun se sapno tak... (Cormorant Garamond, weight 600, italic, high-contrast #9C6A2C) */}
      <text
        x="120"
        y="170"
        textAnchor="middle"
        fill={taglineTextFill}
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontWeight="600"
        fontStyle="italic"
        fontSize="17"
        letterSpacing="0.45"
      >
        {BRAND_CONFIG.tagline}
      </text>
    </svg>
  );
};

/**
 * Simplified Circular Lotus Emblem for Favicon, App Icon & Compact Header Lockups
 * (No monogram, crisp golden circular border, royal maroon & muted gold)
 */
export const ShagunShriSimplifiedIcon: React.FC<{
  variant?: ShagunShriLogoVariant;
  className?: string;
}> = ({ variant = 'dark', className = 'w-10 h-10' }) => {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';
  const bgFill = isDark
    ? BRAND_CONFIG.colors.royalMaroon
    : isLight
      ? '#FFFDF9'
      : 'none';

  const outerBorder = isDark
    ? BRAND_CONFIG.colors.mutedGold
    : BRAND_CONFIG.colors.taglineGold;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        fill={bgFill}
        stroke={outerBorder}
        strokeWidth="2.4"
      />
      <circle
        cx="32"
        cy="32"
        r="26.2"
        fill="none"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.1"
        strokeOpacity="0.85"
      />
      <path
        d="M32 13 C38 22 39 32 32 41 C25 32 26 22 32 13 Z"
        fill={isDark ? BRAND_CONFIG.colors.ivory : BRAND_CONFIG.colors.royalMaroon}
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.25"
      />
      <path
        d="M30.5 40 C20 35 16 26 21 17 C27 22 29.5 30 30.5 40 Z"
        fill={bgFill}
        stroke={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
        strokeWidth="1.4"
      />
      <path
        d="M33.5 40 C44 35 48 26 43 17 C37 22 34.5 30 33.5 40 Z"
        fill={bgFill}
        stroke={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
        strokeWidth="1.4"
      />
      <path
        d="M27 41.5 C16 40.5 11 33 13.5 25 C20 27.5 24 33.5 27 41.5 Z"
        stroke={outerBorder}
        strokeWidth="1.3"
        fill="none"
      />
      <path
        d="M37 41.5 C48 40.5 53 33 50.5 25 C44 27.5 40 33.5 37 41.5 Z"
        stroke={outerBorder}
        strokeWidth="1.3"
        fill="none"
      />
      <line
        x1="19"
        y1="46"
        x2="45"
        y2="46"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="46"
        r="2.2"
        fill={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
      />
    </svg>
  );
};
