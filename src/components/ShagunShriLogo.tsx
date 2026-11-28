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
 * - Thin golden circular border (#B89A5E)
 * - Subtle auspicious lotus symbolism (No monogram, no heavy gradients)
 * - Brand name: ShagunShri (Cormorant Garamond, font-weight 600)
 * - Official tagline: Shagun se sapno tak... (Cormorant Garamond, font-weight 500, italic)
 * - Supports 'transparent', 'light' (#FAF7F2), and 'dark' (#782F40) background versions
 */
export const ShagunShriCircularLogo: React.FC<ShagunShriCircularLogoProps> = ({
  variant = 'light',
  className = 'w-32 h-32',
}) => {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';
  const circleFill = isDark
    ? BRAND_CONFIG.colors.royalMaroon
    : isLight
      ? BRAND_CONFIG.colors.ivory
      : 'none';

  const brandTextFill = isDark
    ? BRAND_CONFIG.colors.ivory
    : BRAND_CONFIG.colors.royalMaroon;

  const taglineTextFill = isDark
    ? BRAND_CONFIG.colors.champagne
    : isLight
      ? BRAND_CONFIG.colors.royalMaroon
      : BRAND_CONFIG.colors.mutedGold;

  const innerPetalFill = isDark
    ? BRAND_CONFIG.colors.royalMaroon
    : isLight
      ? BRAND_CONFIG.colors.ivory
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
      className={className}
      role="img"
      aria-label={`${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`}
    >
      {/* Thin Golden Circular Border */}
      <circle
        cx="120"
        cy="120"
        r="114"
        fill={circleFill}
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="2"
      />
      <circle
        cx="120"
        cy="120"
        r="106"
        fill="none"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="0.85"
        strokeOpacity="0.65"
      />

      {/* Subtle Auspicious Lotus Symbolism */}
      <g transform="translate(120, 74)">
        <path
          d="M0 -28 C9 -14 11 -1 0 12 C-11 -1 -9 -14 0 -28 Z"
          fill={centerPetalFill}
          stroke={isDark ? BRAND_CONFIG.colors.ivory : BRAND_CONFIG.colors.mutedGold}
          strokeWidth="1.2"
        />
        <path
          d="M-2 10 C-16 3 -22 -9 -15 -22 C-6 -14 -3 -3 -2 10 Z"
          fill={innerPetalFill}
          stroke={innerPetalStroke}
          strokeWidth="1.4"
        />
        <path
          d="M2 10 C16 3 22 -9 15 -22 C6 -14 3 -3 2 10 Z"
          fill={innerPetalFill}
          stroke={innerPetalStroke}
          strokeWidth="1.4"
        />
        <path
          d="M-6 11 C-22 10 -31 1 -28 -11 C-18 -8 -11 0 -6 11 Z"
          stroke={BRAND_CONFIG.colors.mutedGold}
          strokeWidth="1.3"
          fill="none"
        />
        <path
          d="M6 11 C22 10 31 1 28 -11 C18 -8 11 0 6 11 Z"
          stroke={BRAND_CONFIG.colors.mutedGold}
          strokeWidth="1.3"
          fill="none"
        />
        <line
          x1="-22"
          y1="16"
          x2="22"
          y2="16"
          stroke={BRAND_CONFIG.colors.mutedGold}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle
          cx="0"
          cy="16"
          r="2"
          fill={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
        />
      </g>

      {/* Brand Name: ShagunShri (Cormorant Garamond, weight 600) */}
      <text
        x="120"
        y="134"
        textAnchor="middle"
        fill={brandTextFill}
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontWeight="600"
        fontSize="33"
        letterSpacing="0.5"
      >
        {BRAND_CONFIG.name}
      </text>

      {/* Thin Golden Divider */}
      <line
        x1="76"
        y1="147"
        x2="164"
        y2="147"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="0.9"
        strokeOpacity="0.75"
      />

      {/* Official Tagline: Shagun se sapno tak... (Cormorant Garamond, weight 500, italic) */}
      <text
        x="120"
        y="168"
        textAnchor="middle"
        fill={taglineTextFill}
        fontFamily="'Cormorant Garamond', Georgia, serif"
        fontWeight="500"
        fontStyle="italic"
        fontSize="15.5"
        letterSpacing="0.3"
      >
        {BRAND_CONFIG.tagline}
      </text>
    </svg>
  );
};

/**
 * Simplified Circular Lotus Emblem for Favicon, App Icon & Compact Header Lockups
 * (No monogram, thin golden circular border, royal maroon & muted gold)
 */
export const ShagunShriSimplifiedIcon: React.FC<{
  variant?: ShagunShriLogoVariant;
  className?: string;
}> = ({ variant = 'dark', className = 'w-9 h-9' }) => {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';
  const bgFill = isDark
    ? BRAND_CONFIG.colors.royalMaroon
    : isLight
      ? BRAND_CONFIG.colors.ivory
      : 'none';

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
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="2"
      />
      <circle
        cx="32"
        cy="32"
        r="26.5"
        fill="none"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="0.9"
        strokeOpacity="0.7"
      />
      <path
        d="M32 13 C38 22 39 32 32 41 C25 32 26 22 32 13 Z"
        fill={isDark ? BRAND_CONFIG.colors.ivory : BRAND_CONFIG.colors.royalMaroon}
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.2"
      />
      <path
        d="M30.5 40 C20 35 16 26 21 17 C27 22 29.5 30 30.5 40 Z"
        fill={bgFill}
        stroke={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
        strokeWidth="1.3"
      />
      <path
        d="M33.5 40 C44 35 48 26 43 17 C37 22 34.5 30 33.5 40 Z"
        fill={bgFill}
        stroke={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
        strokeWidth="1.3"
      />
      <path
        d="M27 41.5 C16 40.5 11 33 13.5 25 C20 27.5 24 33.5 27 41.5 Z"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.2"
        fill="none"
      />
      <path
        d="M37 41.5 C48 40.5 53 33 50.5 25 C44 27.5 40 33.5 37 41.5 Z"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.2"
        fill="none"
      />
      <line
        x1="19"
        y1="46"
        x2="45"
        y2="46"
        stroke={BRAND_CONFIG.colors.mutedGold}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="46"
        r="2"
        fill={isDark ? BRAND_CONFIG.colors.champagne : BRAND_CONFIG.colors.royalMaroon}
      />
    </svg>
  );
};
