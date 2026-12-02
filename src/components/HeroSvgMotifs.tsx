import React, { useId } from 'react';
import type { CoverImageTransform } from '../data/shagunlyData';
import type {
  HeroBackgroundPatternId,
  HeroDividerId,
  HeroPhotoFrameId,
} from '../data/heroDesigns';
import { getImageObjectPositionCss } from '../services/cloudinary';
import { OptimizedPicture } from './OptimizedPicture';

// ============================================================================
// 1. 25 Original Decorative Dividers (Pure Inline JSX SVG — Zero XSS)
// ============================================================================

export interface HeroDecorativeDividerProps {
  dividerId: HeroDividerId;
  primaryColor: string;
  accentColor: string;
  darkSurface?: boolean;
  animated?: boolean;
  compact?: boolean;
  className?: string;
}

export const HeroDecorativeDivider: React.FC<HeroDecorativeDividerProps> = ({
  dividerId,
  primaryColor,
  accentColor,
  darkSurface = false,
  animated = false,
  compact = false,
  className = '',
}) => {
  const strokeMain = darkSurface ? '#F3D89B' : accentColor;
  const strokeAlt = darkSurface ? '#FFFFFF' : primaryColor;
  const widthClass = compact ? 'w-28 h-4' : 'w-44 sm:w-56 h-7';
  const animClass = animated ? 'shagun-anim-golden-particles' : '';

  return (
    <div
      className={`flex items-center justify-center pointer-events-none select-none ${animClass} ${className}`}
      data-hero-divider={dividerId}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 32"
        fill="none"
        className={widthClass}
        xmlns="http://www.w3.org/2000/svg"
      >
        {dividerId === 'hairline-gold' && (
          <>
            <line x1="16" y1="16" x2="106" y2="16" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.65" />
            <circle cx="120" cy="16" r="2.5" fill={strokeMain} />
            <line x1="134" y1="16" x2="224" y2="16" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.65" />
          </>
        )}

        {dividerId === 'diamond-dot' && (
          <>
            <line x1="22" y1="16" x2="98" y2="16" stroke={strokeAlt} strokeWidth="1" strokeOpacity="0.35" />
            <path d="M120 10L126 16L120 22L114 16Z" stroke={strokeMain} strokeWidth="1.4" fill={strokeMain} fillOpacity="0.18" />
            <circle cx="105" cy="16" r="1.4" fill={strokeMain} />
            <circle cx="135" cy="16" r="1.4" fill={strokeMain} />
            <line x1="142" y1="16" x2="218" y2="16" stroke={strokeAlt} strokeWidth="1" strokeOpacity="0.35" />
          </>
        )}

        {dividerId === 'floral-sprig' && (
          <>
            <path d="M24 16H94" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.55" />
            <path d="M104 16C110 10 116 10 120 16C124 10 130 10 136 16C130 22 124 22 120 16C116 22 110 22 104 16Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.22" />
            <circle cx="120" cy="16" r="2" fill={strokeAlt} />
            <path d="M146 16H216" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.55" />
          </>
        )}

        {dividerId === 'diya-flame' && (
          <>
            <line x1="20" y1="19" x2="96" y2="19" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.6" />
            <path d="M111 20C113 24 127 24 129 20H111Z" fill={strokeAlt} fillOpacity="0.85" />
            <path d="M120 6C123.5 11 124 15 120 18C116 15 116.5 11 120 6Z" fill={strokeMain} />
            <line x1="144" y1="19" x2="220" y2="19" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.6" />
          </>
        )}

        {dividerId === 'marigold-garland' && (
          <>
            <path d="M20 12Q70 22 120 12Q170 22 220 12" stroke={strokeMain} strokeWidth="1.2" strokeOpacity="0.65" />
            <circle cx="70" cy="17" r="3.5" fill={strokeMain} fillOpacity="0.85" />
            <circle cx="120" cy="13" r="4.2" fill={strokeAlt} fillOpacity="0.85" />
            <circle cx="170" cy="17" r="3.5" fill={strokeMain} fillOpacity="0.85" />
          </>
        )}

        {dividerId === 'lotus-crest' && (
          <>
            <line x1="18" y1="19" x2="96" y2="19" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
            <path d="M120 7C123 12 124 17 120 21C116 17 117 12 120 7Z" stroke={strokeMain} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.25" />
            <path d="M120 21C112 19 107 14 108 10C113 12 117 16 120 21Z" stroke={strokeAlt} strokeWidth="1.1" />
            <path d="M120 21C128 19 133 14 132 10C127 12 123 16 120 21Z" stroke={strokeAlt} strokeWidth="1.1" />
            <line x1="144" y1="19" x2="222" y2="19" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
          </>
        )}

        {dividerId === 'double-filigree' && (
          <>
            <line x1="14" y1="14" x2="98" y2="14" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.7" />
            <line x1="28" y1="18" x2="98" y2="18" stroke={strokeAlt} strokeWidth="0.8" strokeOpacity="0.4" />
            <circle cx="120" cy="16" r="5" stroke={strokeMain} strokeWidth="1.2" />
            <circle cx="120" cy="16" r="2" fill={strokeAlt} />
            <line x1="142" y1="14" x2="226" y2="14" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.7" />
            <line x1="142" y1="18" x2="212" y2="18" stroke={strokeAlt} strokeWidth="0.8" strokeOpacity="0.4" />
          </>
        )}

        {dividerId === 'botanical-vine' && (
          <>
            <path d="M22 18C52 10 82 22 112 16" stroke={strokeAlt} strokeWidth="1.1" strokeOpacity="0.6" />
            <path d="M128 16C158 22 188 10 218 18" stroke={strokeAlt} strokeWidth="1.1" strokeOpacity="0.6" />
            <ellipse cx="78" cy="14" rx="4" ry="2" transform="rotate(-20 78 14)" fill={strokeMain} fillOpacity="0.75" />
            <ellipse cx="162" cy="14" rx="4" ry="2" transform="rotate(20 162 14)" fill={strokeMain} fillOpacity="0.75" />
            <circle cx="120" cy="16" r="2.6" fill={strokeMain} />
          </>
        )}

        {dividerId === 'arch-kalash' && (
          <>
            <line x1="16" y1="19" x2="98" y2="19" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
            <path d="M113 17C113 13 127 13 127 17C127 21 124 23 120 23C116 23 113 21 113 17Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.22" />
            <path d="M117 12H123L120 7Z" fill={strokeMain} />
            <line x1="142" y1="19" x2="224" y2="19" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
          </>
        )}

        {dividerId === 'starlight-constellation' && (
          <>
            <line x1="20" y1="16" x2="92" y2="16" stroke={strokeMain} strokeWidth="0.8" strokeDasharray="3 4" strokeOpacity="0.7" />
            <path d="M120 7L122 14L129 16L122 18L120 25L118 18L111 16L118 14Z" fill={strokeMain} />
            <circle cx="101" cy="16" r="1.6" fill={strokeAlt} />
            <circle cx="139" cy="16" r="1.6" fill={strokeAlt} />
            <line x1="148" y1="16" x2="220" y2="16" stroke={strokeMain} strokeWidth="0.8" strokeDasharray="3 4" strokeOpacity="0.7" />
          </>
        )}

        {dividerId === 'vintage-scrollwork' && (
          <>
            <path d="M28 16C48 8 68 24 94 16C102 13 108 10 112 16" stroke={strokeMain} strokeWidth="1.2" strokeOpacity="0.75" />
            <circle cx="120" cy="16" r="3.2" stroke={strokeAlt} strokeWidth="1.2" />
            <path d="M128 16C132 10 138 13 146 16C172 24 192 8 212 16" stroke={strokeMain} strokeWidth="1.2" strokeOpacity="0.75" />
          </>
        )}

        {dividerId === 'ribbon-seal' && (
          <>
            <line x1="16" y1="16" x2="96" y2="16" stroke={strokeAlt} strokeWidth="1" strokeOpacity="0.4" />
            <rect x="104" y="10" width="32" height="12" rx="6" stroke={strokeMain} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.14" />
            <circle cx="120" cy="16" r="2.2" fill={strokeAlt} />
            <line x1="144" y1="16" x2="224" y2="16" stroke={strokeAlt} strokeWidth="1" strokeOpacity="0.4" />
          </>
        )}

        {dividerId === 'mughal-arabesque' && (
          <>
            <line x1="14" y1="16" x2="88" y2="16" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.65" />
            <path d="M96 16Q108 6 120 16Q132 6 144 16Q132 26 120 16Q108 26 96 16Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.2" />
            <circle cx="120" cy="16" r="2" fill={strokeAlt} />
            <line x1="152" y1="16" x2="226" y2="16" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.65" />
          </>
        )}

        {dividerId === 'peacock-feather' && (
          <>
            <line x1="20" y1="17" x2="96" y2="17" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
            <ellipse cx="120" cy="15" rx="9" ry="7" stroke={strokeMain} strokeWidth="1.3" fill={strokeMain} fillOpacity="0.18" />
            <ellipse cx="120" cy="15" rx="4" ry="3.5" fill={strokeAlt} />
            <line x1="144" y1="17" x2="220" y2="17" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
          </>
        )}

        {dividerId === 'imperial-paisley' && (
          <>
            <line x1="16" y1="16" x2="94" y2="16" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
            <path d="M108 16C104 11 112 7 116 12C119 16 113 21 108 16Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.22" />
            <path d="M132 16C136 11 128 7 124 12C121 16 127 21 132 16Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.22" />
            <circle cx="120" cy="16" r="1.8" fill={strokeMain} />
            <line x1="146" y1="16" x2="224" y2="16" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.6" />
          </>
        )}

        {dividerId === 'art-deco-chevron' && (
          <>
            <line x1="16" y1="16" x2="92" y2="16" stroke={strokeMain} strokeWidth="1.2" />
            <path d="M102 16L112 8L120 16L128 8L138 16L128 24L120 16L112 24Z" stroke={strokeAlt} strokeWidth="1.3" fill={strokeMain} fillOpacity="0.2" />
            <line x1="148" y1="16" x2="224" y2="16" stroke={strokeMain} strokeWidth="1.2" />
          </>
        )}

        {dividerId === 'palace-dome' && (
          <>
            <line x1="18" y1="20" x2="92" y2="20" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.65" />
            <path d="M104 20C104 12 112 7 120 7C128 7 136 12 136 20Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.18" />
            <line x1="120" y1="4" x2="120" y2="7" stroke={strokeMain} strokeWidth="1.4" />
            <line x1="148" y1="20" x2="222" y2="20" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.65" />
          </>
        )}

        {dividerId === 'jade-trellis' && (
          <>
            <line x1="20" y1="16" x2="96" y2="16" stroke={strokeAlt} strokeWidth="1" strokeOpacity="0.5" />
            <rect x="106" y="11" width="10" height="10" transform="rotate(45 111 16)" stroke={strokeMain} strokeWidth="1.1" />
            <rect x="115" y="11" width="10" height="10" transform="rotate(45 120 16)" stroke={strokeAlt} strokeWidth="1.1" fill={strokeMain} fillOpacity="0.24" />
            <rect x="124" y="11" width="10" height="10" transform="rotate(45 129 16)" stroke={strokeMain} strokeWidth="1.1" />
            <line x1="144" y1="16" x2="220" y2="16" stroke={strokeAlt} strokeWidth="1" strokeOpacity="0.5" />
          </>
        )}

        {dividerId === 'sunburst-crest' && (
          <>
            <line x1="16" y1="17" x2="96" y2="17" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.65" />
            <circle cx="120" cy="17" r="4" fill={strokeMain} />
            <path d="M120 6V10M120 24V28M109 17H113M127 17H131M112 9L115 12M128 9L125 12" stroke={strokeAlt} strokeWidth="1.2" strokeLinecap="round" />
            <line x1="144" y1="17" x2="224" y2="17" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.65" />
          </>
        )}

        {dividerId === 'watercolour-stroke' && (
          <>
            <path d="M36 16C74 12 110 20 144 15C168 12 188 18 206 15" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" strokeOpacity="0.28" />
            <path d="M56 16C94 14 134 18 184 15" stroke={strokeAlt} strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.65" />
          </>
        )}

        {dividerId === 'shahi-kundan' && (
          <>
            <line x1="12" y1="16" x2="88" y2="16" stroke={strokeMain} strokeWidth="1.2" />
            <polygon points="104,16 110,10 116,16 110,22" fill={strokeMain} fillOpacity="0.7" />
            <polygon points="120,7 128,16 120,25 112,16" stroke={strokeAlt} strokeWidth="1.3" fill={strokeMain} fillOpacity="0.3" />
            <polygon points="124,16 130,10 136,16 130,22" fill={strokeMain} fillOpacity="0.7" />
            <line x1="152" y1="16" x2="228" y2="16" stroke={strokeMain} strokeWidth="1.2" />
          </>
        )}

        {dividerId === 'sovereign-crown' && (
          <>
            <line x1="16" y1="20" x2="94" y2="20" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.75" />
            <path d="M107 20L105 10L113 15L120 7L127 15L135 10L133 20Z" stroke={strokeAlt} strokeWidth="1.2" fill={strokeMain} fillOpacity="0.3" />
            <line x1="146" y1="20" x2="224" y2="20" stroke={strokeMain} strokeWidth="1.1" strokeOpacity="0.75" />
          </>
        )}

        {dividerId === 'heritage-mandala' && (
          <>
            <line x1="14" y1="16" x2="92" y2="16" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.65" />
            <circle cx="120" cy="16" r="8" stroke={strokeMain} strokeWidth="1.1" strokeDasharray="2 2" />
            <circle cx="120" cy="16" r="4.5" stroke={strokeAlt} strokeWidth="1.1" fill={strokeMain} fillOpacity="0.25" />
            <circle cx="120" cy="16" r="1.5" fill={strokeAlt} />
            <line x1="148" y1="16" x2="226" y2="16" stroke={strokeMain} strokeWidth="1" strokeOpacity="0.65" />
          </>
        )}

        {dividerId === 'zari-scallop' && (
          <>
            <path d="M16 16Q28 9 40 16T64 16T88 16T112 16T136 16T160 16T184 16T208 16T224 16" stroke={strokeMain} strokeWidth="1.3" strokeOpacity="0.75" />
            <circle cx="120" cy="16" r="2.8" fill={strokeAlt} />
          </>
        )}

        {dividerId === 'royal-sash' && (
          <>
            <line x1="12" y1="13" x2="228" y2="13" stroke={strokeMain} strokeWidth="0.9" strokeOpacity="0.55" />
            <line x1="28" y1="19" x2="212" y2="19" stroke={strokeAlt} strokeWidth="0.9" strokeOpacity="0.45" />
            <rect x="114" y="10" width="12" height="12" transform="rotate(45 120 16)" fill={strokeMain} stroke={strokeAlt} strokeWidth="1" />
          </>
        )}
      </svg>
    </div>
  );
};

// ============================================================================
// 2. 15 Original Photograph Frame Styles (Preserving Uploaded Focal Points)
// ============================================================================

export interface HeroFramedPhotoProps {
  frameId: HeroPhotoFrameId;
  src?: string | null;
  alt: string;
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor: string;
  heroTransform?: CoverImageTransform;
  customBorderRadiusPx?: number;
  customHeightPx?: number;
  onClick?: () => void;
  interactive?: boolean;
  compact?: boolean;
  className?: string;
}

export const HeroFramedPhoto: React.FC<HeroFramedPhotoProps> = ({
  frameId,
  src,
  alt,
  primaryColor,
  accentColor,
  secondaryAccentColor,
  heroTransform,
  customBorderRadiusPx,
  customHeightPx,
  onClick,
  interactive = false,
  compact = false,
  className = '',
}) => {
  const zoom = (heroTransform?.zoomPct ?? 100) / 100;
  const overlayOpacity = (heroTransform?.overlayOpacityPct ?? 30) / 100;
  const objectPosition = getImageObjectPositionCss(heroTransform?.focalPoint);
  const explicitAspect = heroTransform?.aspectRatio;

  const aspectClass =
    customHeightPx && customHeightPx > 0
      ? ''
      : explicitAspect === '1:1'
      ? 'aspect-square'
      : explicitAspect === '3:4'
      ? 'aspect-[3/4]'
      : explicitAspect === '4:3'
      ? 'aspect-[4/3]'
      : frameId === 'full-width-cinematic'
      ? 'aspect-[21/9]'
      : frameId === 'oval-portrait'
      ? 'aspect-[4/3]'
      : frameId === 'royal-arch' || frameId === 'lotus-arch' || frameId === 'palace-jharokha'
      ? 'aspect-[4/3]'
      : 'aspect-[16/9]';

  const shapeRadiusClass =
    typeof customBorderRadiusPx === 'number'
      ? ''
      : frameId === 'minimal-borderless'
      ? 'rounded-xl'
      : frameId === 'oval-portrait'
      ? 'rounded-[46%_46%_46%_46%/50%_50%_50%_50%]'
      : frameId === 'royal-arch' || frameId === 'lotus-arch' || frameId === 'palace-jharokha'
      ? 'rounded-t-[160px] rounded-b-2xl'
      : frameId === 'art-deco-frame' || frameId === 'full-width-cinematic'
      ? 'rounded-lg'
      : 'rounded-2xl sm:rounded-3xl';

  const outerWrapperStyle: React.CSSProperties =
    frameId === 'minimal-borderless'
      ? {}
      : frameId === 'classic-thin'
      ? { padding: compact ? '3px' : '6px', border: `1px solid ${accentColor}`, background: '#FFFFFFAA' }
      : frameId === 'elegant-double' || frameId === 'imperial-ornament' || frameId === 'shahi-signature-frame'
      ? { padding: compact ? '3px' : '6px', border: `2px solid ${accentColor}` }
      : {};

  if (typeof customBorderRadiusPx === 'number') {
    outerWrapperStyle.borderRadius = `${customBorderRadiusPx}px`;
  }

  const showCornerOrnaments =
    frameId === 'floral-corner' ||
    frameId === 'botanical-frame' ||
    frameId === 'art-deco-frame' ||
    frameId === 'imperial-ornament' ||
    frameId === 'shahi-signature-frame';

  const showCrownFinial =
    frameId === 'lotus-arch' ||
    frameId === 'palace-jharokha' ||
    frameId === 'shahi-signature-frame';

  return (
    <div
      className={`relative ${interactive ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
      data-hero-frame={frameId}
    >
      {/* Layered Editorial offset sheet */}
      {frameId === 'layered-editorial' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-2 translate-y-2 rounded-2xl sm:rounded-3xl opacity-35 pointer-events-none"
          style={{
            backgroundColor: accentColor,
            border: `1px solid ${primaryColor}`,
          }}
        />
      )}

      {/* Optional top arch finial SVG */}
      {showCrownFinial && !compact && (
        <div className="flex justify-center -mb-2 relative z-20 pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 80 20" className="w-16 h-4" fill="none">
            <path d="M12 18C26 16 34 10 40 3C46 10 54 16 68 18" stroke={accentColor} strokeWidth="1.5" />
            <circle cx="40" cy="4" r="2.5" fill={primaryColor} />
          </svg>
        </div>
      )}

      <div
        className={`relative transition-all ${shapeRadiusClass}`}
        style={outerWrapperStyle}
      >
        <div
          className={`relative overflow-hidden ${aspectClass} ${shapeRadiusClass} ${
            frameId === 'minimal-borderless' ? 'shadow-md' : 'border-2 shadow-md'
          }`}
          style={{
            borderColor: frameId === 'minimal-borderless' ? 'transparent' : accentColor,
            background: `linear-gradient(135deg, ${primaryColor}18, ${accentColor}18, ${secondaryAccentColor}18)`,
            ...(typeof customBorderRadiusPx === 'number'
              ? { borderRadius: `${customBorderRadiusPx}px` }
              : {}),
            ...(typeof customHeightPx === 'number' && customHeightPx > 0
              ? { height: `${customHeightPx}px` }
              : {}),
          }}
        >
          {src ? (
            <OptimizedPicture
              src={src}
              alt={alt}
              className="w-full h-full object-cover"
              style={{
                objectPosition,
                transform: `scale(${zoom})`,
              }}
              loading="eager"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 opacity-75">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                Celebration Photograph
              </span>
            </div>
          )}

          {/* Subtle protective twilight gradient along bottom edge */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(to top, rgba(16, 10, 8, ${
                overlayOpacity * 0.42
              }) 0%, transparent 55%)`,
            }}
          />

          {/* Palace Jharokha inner cusped arch trim */}
          {frameId === 'palace-jharokha' && (
            <div
              aria-hidden="true"
              className="absolute inset-2 pointer-events-none rounded-t-[140px] rounded-b-xl border"
              style={{ borderColor: `${accentColor}AA` }}
            />
          )}

          {/* Botanical / Floral / Art Deco Corner Flouishes */}
          {showCornerOrnaments && !compact && (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                className="absolute top-2.5 left-2.5 w-7 h-7 pointer-events-none"
                fill="none"
              >
                {frameId === 'art-deco-frame' ? (
                  <path d="M2 24V2H24M7 18V7H18" stroke={accentColor} strokeWidth="1.6" />
                ) : (
                  <path d="M4 22C4 10 10 4 22 4M8 14C10 9 14 7 18 7" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
                )}
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                className="absolute top-2.5 right-2.5 w-7 h-7 pointer-events-none scale-x-[-1]"
                fill="none"
              >
                {frameId === 'art-deco-frame' ? (
                  <path d="M2 24V2H24M7 18V7H18" stroke={accentColor} strokeWidth="1.6" />
                ) : (
                  <path d="M4 22C4 10 10 4 22 4M8 14C10 9 14 7 18 7" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
                )}
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                className="absolute bottom-2.5 left-2.5 w-7 h-7 pointer-events-none scale-y-[-1]"
                fill="none"
              >
                {frameId === 'art-deco-frame' ? (
                  <path d="M2 24V2H24M7 18V7H18" stroke={accentColor} strokeWidth="1.6" />
                ) : (
                  <path d="M4 22C4 10 10 4 22 4M8 14C10 9 14 7 18 7" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
                )}
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                className="absolute bottom-2.5 right-2.5 w-7 h-7 pointer-events-none scale-[-1]"
                fill="none"
              >
                {frameId === 'art-deco-frame' ? (
                  <path d="M2 24V2H24M7 18V7H18" stroke={accentColor} strokeWidth="1.6" />
                ) : (
                  <path d="M4 22C4 10 10 4 22 4M8 14C10 9 14 7 18 7" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
                )}
              </svg>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. Lightweight SVG Background Texture Overlay (Unique IDs — Zero Collision)
// ============================================================================

export interface HeroBackgroundPatternProps {
  patternId: HeroBackgroundPatternId;
  primaryColor: string;
  accentColor: string;
  darkSurface?: boolean;
  decorIntensity?: 'minimal' | 'balanced' | 'ornate' | 'grand';
}

export const HeroBackgroundPattern: React.FC<HeroBackgroundPatternProps> = ({
  patternId,
  primaryColor,
  accentColor,
  darkSurface = false,
  decorIntensity = 'balanced',
}) => {
  const reactUid = useId().replace(/:/g, '');
  if (patternId === 'none' || decorIntensity === 'minimal') {
    return null;
  }

  const patId = `shg-pat-${reactUid}-${patternId}`;
  const strokeCol = darkSurface ? '#F3D89B' : accentColor;
  const fillCol = darkSurface ? '#FFFFFF' : primaryColor;
  const baseOpacity =
    decorIntensity === 'grand' || decorIntensity === 'ornate' ? 0.14 : 0.085;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none overflow-hidden select-none"
      style={{ opacity: baseOpacity }}
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          {(patternId === 'hairline-grid' || patternId === 'editorial-rules' || patternId === 'imperial-columns') && (
            <pattern id={patId} width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M48 0H0V48" fill="none" stroke={strokeCol} strokeWidth="0.9" />
            </pattern>
          )}
          {(patternId === 'botanical-sprigs' || patternId === 'floral-trail' || patternId === 'meadow-grain' || patternId === 'watercolour-bloom') && (
            <pattern id={patId} width="84" height="84" patternUnits="userSpaceOnUse">
              <path d="M18 42C28 24 44 24 54 42C44 60 28 60 18 42Z" fill="none" stroke={strokeCol} strokeWidth="1" />
              <circle cx="68" cy="20" r="3" fill={fillCol} fillOpacity="0.45" />
            </pattern>
          )}
          {(patternId === 'toran-scallop' || patternId === 'courtyard-arches' || patternId === 'banarasi-zari') && (
            <pattern id={patId} width="64" height="44" patternUnits="userSpaceOnUse">
              <path d="M0 36C12 10 52 10 64 36" fill="none" stroke={strokeCol} strokeWidth="1.1" />
              <circle cx="32" cy="18" r="2.2" fill={strokeCol} />
            </pattern>
          )}
          {(patternId === 'golden-lattice' || patternId === 'emerald-trellis' || patternId === 'mughal-jali' || patternId === 'velvet-brocade') && (
            <pattern id={patId} width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M22 2L42 22L22 42L2 22Z" fill="none" stroke={strokeCol} strokeWidth="1" />
              <circle cx="22" cy="22" r="2" fill={fillCol} fillOpacity="0.4" />
            </pattern>
          )}
          {(patternId === 'mandala-halo' || patternId === 'lotus-petals' || patternId === 'vintage-filigree' || patternId === 'sovereign-guilloche' || patternId === 'darbar-crest-mosaic') && (
            <pattern id={patId} width="96" height="96" patternUnits="userSpaceOnUse">
              <circle cx="48" cy="48" r="32" fill="none" stroke={strokeCol} strokeWidth="0.9" strokeDasharray="3 3" />
              <circle cx="48" cy="48" r="14" fill="none" stroke={fillCol} strokeWidth="0.8" />
            </pattern>
          )}
          {(patternId === 'starlight-speckle' || patternId === 'celestial-orbits' || patternId === 'royal-sunburst') && (
            <pattern id={patId} width="90" height="90" patternUnits="userSpaceOnUse">
              <circle cx="45" cy="45" r="28" fill="none" stroke={strokeCol} strokeWidth="0.8" strokeDasharray="2 5" />
              <path d="M20 20L22 26L28 28L22 30L20 36L18 30L12 28L18 26Z" fill={strokeCol} />
              <circle cx="72" cy="70" r="2" fill={strokeCol} />
            </pattern>
          )}
          {(patternId === 'art-deco-fans' || patternId === 'peacock-plumes') && (
            <pattern id={patId} width="64" height="48" patternUnits="userSpaceOnUse">
              <path d="M0 48A32 32 0 0 1 64 48M12 48A20 20 0 0 1 52 48M24 48A8 8 0 0 1 40 48" fill="none" stroke={strokeCol} strokeWidth="1" />
            </pattern>
          )}
          {(patternId === 'petal-wash' || patternId === 'marigold-confet' || patternId === 'champagne-sheen' || patternId === 'linen-weave' || patternId === 'cinematic-vignette') && (
            <pattern id={patId} width="56" height="56" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="18" r="2.2" fill={strokeCol} />
              <circle cx="42" cy="36" r="1.6" fill={fillCol} fillOpacity="0.55" />
            </pattern>
          )}
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patId})`} />
      </svg>
    </div>
  );
};
