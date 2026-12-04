import React from 'react';
import type { WebsiteDesignPresetSpec } from '../../data/websiteDesignPresets';
import type { WebsiteThemeExtendedSpec } from '../../data/websiteThemes';
import { SHAGUNLY_IMAGES } from '../../data/shagunlyData';
import { isThemeCompatibleWithPreset } from '../../utils/designThemeCompatibility';

export interface WebsiteDesignThumbnailProps {
  preset: WebsiteDesignPresetSpec;
  activeTheme?: WebsiteThemeExtendedSpec;
  heroImage?: string;
  coupleImage?: string;
  sampleTitle?: string;
  sampleNames?: string;
  sampleDate?: string;
  sampleCity?: string;
  compact?: boolean;
  selected?: boolean;
}

/**
 * Realistic rendered miniature website thumbnail showcasing the genuine structural
 * composition, variant geometry, typography pairing, frame shape, and real celebration
 * imagery of each of the 60 ShagunShri designs — tinted seamlessly by any compatible Colour Theme.
 */
export const WebsiteDesignThumbnail: React.FC<WebsiteDesignThumbnailProps> = React.memo(({
  preset,
  activeTheme,
  heroImage,
  coupleImage,
  sampleTitle = 'Wedding Celebration',
  sampleNames = 'Aarav & Ananya',
  sampleDate = '18 Dec 2027',
  sampleCity = 'Udaipur',
  compact = false,
  selected = false,
}) => {
  const { compositionType, compositionVariant, heroPhotoPlacement } = preset;

  const isThemeCompatible = activeTheme
    ? isThemeCompatibleWithPreset(preset, activeTheme)
    : false;

  const effectivePalette =
    activeTheme && isThemeCompatible
      ? {
          primaryColor: activeTheme.primaryColor,
          accentColor: activeTheme.accentColor,
          secondaryAccentColor: activeTheme.secondaryAccentColor || activeTheme.accentColor,
          canvasBg: activeTheme.canvasBg,
          surfaceBg: activeTheme.surfaceBg || activeTheme.canvasBg,
          textColor: activeTheme.textColor,
          borderColor: activeTheme.borderColor,
          isDarkTheme: Boolean(activeTheme.isDarkTheme),
        }
      : preset.palette;

  const coverSrc = heroImage || SHAGUNLY_IMAGES.heroWedding;
  const portraitSrc = coupleImage || SHAGUNLY_IMAGES.demoCouple;
  const venueSrc = SHAGUNLY_IMAGES.themePalace;
  const journeySrc = SHAGUNLY_IMAGES.goalHoneymoon;

  const isArch =
    preset.heroPhotoFrameId === 'royal-arch' ||
    preset.heroPhotoFrameId === 'lotus-arch' ||
    preset.heroPhotoFrameId === 'palace-jharokha' ||
    preset.heroPhotoFrameId === 'shahi-signature-frame';
  const isOval = preset.heroPhotoFrameId === 'oval-portrait';

  const frameRadius = isArch
    ? '999px 999px 6px 6px'
    : isOval
    ? '999px'
    : preset.buttonStyle === 'pill'
    ? '12px'
    : '6px';

  const headingFontClass =
    preset.fontPairing === 'bodoni-jakarta' || preset.fontPairing === 'playfair-dm'
      ? 'font-serif-luxury tracking-tight'
      : 'font-serif-luxury';

  const navBg =
    preset.navStyle === 'dark-velvet'
      ? '#160E15'
      : preset.navStyle === 'minimal-transparent'
      ? effectivePalette.isDarkTheme
        ? 'rgba(20,14,18,0.65)'
        : 'transparent'
      : `${effectivePalette.surfaceBg}EA`;

  const navTextColor =
    preset.navStyle === 'dark-velvet'
      ? '#F7E7CE'
      : effectivePalette.primaryColor;

  const btnTextColor = effectivePalette.isDarkTheme ? '#171214' : '#FFFFFF';

  const photoContainerStyle: React.CSSProperties = {
    borderColor: effectivePalette.accentColor,
    borderRadius: frameRadius,
    backgroundColor: `${effectivePalette.primaryColor}18`,
  };

  const isWeddingContext = /wedding|nikah|anand|vivaah|shaadi|engagement|ring/i.test(sampleTitle);
  const milestoneLabels = isWeddingContext
    ? [
        { label: 'Mehendi', sub: 'Day 1' },
        { label: 'Sangeet', sub: 'Evening' },
        { label: 'Ceremony', sub: 'Main' },
      ]
    : [
        { label: 'Welcome', sub: 'Arrival' },
        { label: 'Moments', sub: 'Main' },
        { label: 'Feast', sub: 'Dinner' },
      ];

  const isSplitReversed =
    compositionType === 'asymmetric-content'
      ? heroPhotoPlacement !== 'left'
      : compositionVariant === 'split-right' || heroPhotoPlacement === 'right';

  return (
    <div
      data-testid={`design-thumbnail-${preset.id}`}
      data-composition={compositionType}
      data-composition-variant={compositionVariant || ''}
      className={`w-full rounded-xl border overflow-hidden select-none relative transition-colors ${
        compact ? 'h-32' : 'h-40'
      } ${selected ? 'ring-2 ring-[#782F40]/40' : ''}`}
      style={{
        backgroundColor: effectivePalette.canvasBg,
        color: effectivePalette.textColor,
        borderColor: selected ? '#782F40' : effectivePalette.borderColor,
      }}
    >
      {/* Top Miniature Celebration Site Navigation Bar */}
      <div
        className="h-5 px-2.5 flex items-center justify-between border-b text-[7px] font-semibold"
        style={{
          borderColor:
            preset.navStyle === 'minimal-transparent'
              ? 'transparent'
              : effectivePalette.borderColor,
          backgroundColor: navBg,
        }}
      >
        <span className="truncate max-w-[55%]" style={{ color: navTextColor }}>
          {sampleNames}
        </span>
        <div
          className="flex items-center gap-2 text-[6px] opacity-75"
          style={{
            color:
              preset.navStyle === 'dark-velvet'
                ? '#FAF7F2'
                : effectivePalette.textColor,
          }}
        >
          <span>Story</span>
          <span>Events</span>
          <span>Wishlist</span>
        </div>
      </div>

      {/* Rendered Miniature Composition Body */}
      <div className="p-2.5 h-[calc(100%-1.25rem)] flex flex-col justify-between gap-1.5">
        {compositionType === 'split-screen' ||
        (compositionType === 'asymmetric-content' &&
          compositionVariant !== 'centered-postcard' &&
          compositionVariant !== 'asymmetric-dual') ? (
          <div className="grid grid-cols-12 gap-2 items-center flex-1 min-h-0">
            <div
              className={`col-span-7 space-y-1 ${
                isSplitReversed ? 'order-2 pl-1' : 'pr-1'
              }`}
            >
              <div
                className="text-[6.5px] font-bold uppercase tracking-wider truncate"
                style={{ color: effectivePalette.accentColor }}
              >
                {sampleTitle}
              </div>
              <div
                className={`${headingFontClass} text-[12px] font-bold leading-tight truncate`}
                style={{ color: effectivePalette.primaryColor }}
              >
                {sampleNames}
              </div>
              <div className="text-[6.5px] opacity-75 truncate">
                {sampleDate} · {sampleCity}
              </div>
              <div className="flex items-center gap-1 pt-0.5">
                <span
                  className="inline-block px-1.5 py-0.5 text-[6px] font-bold"
                  style={{
                    backgroundColor: effectivePalette.primaryColor,
                    color: btnTextColor,
                    borderRadius: preset.buttonStyle === 'pill' ? '999px' : '3px',
                  }}
                >
                  RSVP
                </span>
                <span
                  className="inline-block px-1.5 py-0.5 text-[6px] font-semibold border"
                  style={{
                    borderColor: effectivePalette.borderColor,
                    borderRadius: preset.buttonStyle === 'pill' ? '999px' : '3px',
                  }}
                >
                  Schedule
                </span>
              </div>
            </div>
            <div
              className={`col-span-5 h-full border overflow-hidden relative ${
                isSplitReversed ? 'order-1' : ''
              }`}
              style={photoContainerStyle}
            >
              <img
                src={portraitSrc}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        ) : compositionType === 'asymmetric-content' && compositionVariant === 'centered-postcard' ? (
          <div
            className="flex-1 rounded-lg border p-1.5 grid grid-cols-12 gap-2 items-center min-h-0"
            style={{
              borderColor: effectivePalette.accentColor,
              backgroundColor: effectivePalette.surfaceBg,
            }}
          >
            <div className="col-span-5 h-full border overflow-hidden" style={photoContainerStyle}>
              <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
            </div>
            <div className="col-span-7 space-y-0.5">
              <div className="text-[6px] font-bold uppercase tracking-wider truncate" style={{ color: effectivePalette.accentColor }}>
                {sampleTitle}
              </div>
              <div className={`${headingFontClass} text-[11px] font-bold truncate`} style={{ color: effectivePalette.primaryColor }}>
                {sampleNames}
              </div>
              <div className="text-[6px] opacity-75 truncate">
                {sampleDate} · {sampleCity}
              </div>
            </div>
          </div>
        ) : compositionType === 'asymmetric-content' && compositionVariant === 'asymmetric-dual' ? (
          <div className="grid grid-cols-12 gap-2 items-center flex-1 min-h-0">
            <div className="col-span-6 space-y-1">
              <div className="text-[6px] font-bold uppercase tracking-wider truncate" style={{ color: effectivePalette.accentColor }}>
                {sampleTitle}
              </div>
              <div className={`${headingFontClass} text-[11px] font-bold truncate`} style={{ color: effectivePalette.primaryColor }}>
                {sampleNames}
              </div>
              <div className="text-[6px] opacity-75 truncate">{sampleDate}</div>
            </div>
            <div className="col-span-6 grid grid-cols-2 gap-1 h-full">
              <div className="border overflow-hidden translate-y-1" style={photoContainerStyle}>
                <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
              </div>
              <div className="border overflow-hidden -translate-y-0.5" style={photoContainerStyle}>
                <img src={coverSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        ) : compositionType === 'full-width-cinematic' ? (
          <div
            className="relative flex-1 rounded-lg border overflow-hidden flex flex-col items-center justify-end text-center p-2"
            style={{ borderColor: effectivePalette.accentColor }}
          >
            <img
              src={coverSrc}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16,10,12,0.18) 0%, rgba(16,10,12,0.78) 100%)',
              }}
            />
            <div className="relative z-10 space-y-0.5 max-w-full">
              <div className="text-[6px] uppercase tracking-[0.2em] text-amber-200 font-semibold truncate">
                {sampleTitle} · {sampleCity}
              </div>
              <div className={`${headingFontClass} text-[13px] font-bold text-white leading-tight truncate`}>
                {sampleNames}
              </div>
              <div className="text-[6px] text-white/80 tabular-nums">{sampleDate}</div>
            </div>
          </div>
        ) : compositionType === 'multi-photo-collage' ? (
          <div className="grid grid-cols-12 gap-2 flex-1 items-center min-h-0">
            <div className="col-span-6 space-y-1">
              <div
                className="text-[6.5px] uppercase font-bold tracking-wider truncate"
                style={{ color: effectivePalette.accentColor }}
              >
                {sampleTitle}
              </div>
              <div
                className={`${headingFontClass} text-[11px] font-bold leading-tight truncate`}
                style={{ color: effectivePalette.primaryColor }}
              >
                {sampleNames}
              </div>
              <div className="text-[6px] opacity-75 truncate">
                {sampleDate} · {sampleCity}
              </div>
            </div>
            <div className="col-span-6 grid grid-cols-2 gap-1 h-full">
              <div className="border row-span-2 overflow-hidden" style={photoContainerStyle}>
                <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
              </div>
              <div className="border overflow-hidden rounded" style={{ borderColor: effectivePalette.accentColor }}>
                <img src={coverSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
              </div>
              <div className="border overflow-hidden rounded" style={{ borderColor: effectivePalette.accentColor }}>
                <img src={venueSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        ) : compositionType === 'editorial-magazine' ? (
          <div className="flex-1 flex flex-col justify-between gap-1.5 min-h-0">
            <div
              className="border-b pb-1 flex items-baseline justify-between gap-1"
              style={{ borderColor: effectivePalette.borderColor }}
            >
              <span
                className={`${headingFontClass} text-[12px] font-bold truncate`}
                style={{ color: effectivePalette.primaryColor }}
              >
                {sampleNames}
              </span>
              <span className="text-[6px] uppercase tracking-widest opacity-65 shrink-0">
                {sampleCity}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1.5 flex-1 min-h-0">
              <div
                className={`col-span-7 border rounded p-1.5 flex flex-col justify-between ${
                  compositionVariant === 'editorial-spread' ? 'order-2' : ''
                }`}
                style={{
                  borderColor: effectivePalette.borderColor,
                  backgroundColor: effectivePalette.surfaceBg,
                }}
              >
                <div className="text-[6.5px] font-semibold leading-snug opacity-85 line-clamp-2">
                  Joyful celebration, cherished memories, and warm blessings.
                </div>
                <div className="text-[6px] font-bold" style={{ color: effectivePalette.accentColor }}>
                  {sampleDate} · Itinerary
                </div>
              </div>
              <div
                className={`col-span-5 border overflow-hidden ${
                  compositionVariant === 'editorial-spread' ? 'order-1' : ''
                }`}
                style={photoContainerStyle}
              >
                <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        ) : compositionType === 'minimal-typography' ? (
          <div className="flex-1 flex items-center justify-between gap-2 px-1 min-h-0">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="text-[6px] uppercase tracking-[0.2em] opacity-65 truncate">
                {sampleTitle}
              </div>
              <div
                className={`${headingFontClass} text-[14px] font-bold leading-none truncate`}
                style={{ color: effectivePalette.primaryColor }}
              >
                {sampleNames}
              </div>
              <div className="w-10 h-px mt-1" style={{ backgroundColor: effectivePalette.accentColor }} />
              <div className="text-[6.5px] opacity-75 truncate">
                {sampleDate} · {sampleCity}
              </div>
            </div>
            <div className="w-14 h-16 border overflow-hidden shrink-0" style={photoContainerStyle}>
              <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
            </div>
          </div>
        ) : compositionType === 'gallery-first' ? (
          <div className="flex-1 flex flex-col gap-1 min-h-0">
            <div className="flex items-baseline justify-between gap-1">
              <span
                className={`${headingFontClass} text-[11px] font-bold truncate`}
                style={{ color: effectivePalette.primaryColor }}
              >
                {sampleNames}
              </span>
              <span className="text-[6px] opacity-65 shrink-0">{sampleDate}</span>
            </div>
            {compositionVariant === 'gallery-staggered' ? (
              <div className="grid grid-cols-12 gap-1 flex-1 min-h-0">
                <div className="col-span-6 border overflow-hidden rounded" style={{ borderColor: effectivePalette.accentColor }}>
                  <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                </div>
                <div className="col-span-6 grid grid-cols-3 gap-0.5">
                  {[coverSrc, venueSrc, journeySrc].map((src, idx) => (
                    <div key={idx} className="border overflow-hidden rounded" style={{ borderColor: effectivePalette.accentColor }}>
                      <img src={src} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1 flex-1 min-h-0">
                {[portraitSrc, coverSrc, venueSrc, journeySrc].map((src, idx) => (
                  <div
                    key={idx}
                    className="border overflow-hidden rounded"
                    style={{ borderColor: idx % 2 === 0 ? effectivePalette.accentColor : effectivePalette.primaryColor }}
                  >
                    <img src={src} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : compositionType === 'timeline-celebration' ? (
          <div className="flex-1 flex flex-col justify-between gap-1 min-h-0">
            <div className="flex items-center justify-between gap-2">
              <div
                className={`${headingFontClass} text-[11px] font-bold truncate`}
                style={{ color: effectivePalette.primaryColor }}
              >
                {sampleNames}
              </div>
              <span className="text-[6px] opacity-70 shrink-0">{sampleCity}</span>
            </div>
            <div className="grid grid-cols-3 gap-1 flex-1 min-h-0">
              {milestoneLabels.map((step, i) => (
                <div
                  key={step.label}
                  className="rounded border p-1 flex flex-col justify-between"
                  style={{
                    borderColor: effectivePalette.borderColor,
                    backgroundColor: effectivePalette.surfaceBg,
                  }}
                >
                  <span
                    className="text-[5.5px] font-bold uppercase"
                    style={{ color: i === 1 ? effectivePalette.primaryColor : effectivePalette.accentColor }}
                  >
                    {step.sub}
                  </span>
                  <span className="text-[6.5px] font-bold truncate">{step.label}</span>
                </div>
              ))}
            </div>
          </div>
        ) : compositionType === 'royal-architectural' && compositionVariant === 'palace-windows' ? (
          <div className="flex-1 flex flex-col justify-between items-center gap-1 min-h-0">
            <div className="grid grid-cols-3 gap-1 w-full flex-1 min-h-0 items-end">
              {[portraitSrc, venueSrc, coverSrc].map((src, idx) => (
                <div
                  key={idx}
                  className="border overflow-hidden rounded-t-full rounded-b-sm h-full"
                  style={{ borderColor: effectivePalette.accentColor }}
                >
                  <img src={src} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
            <div
              className={`${headingFontClass} text-[10.5px] font-bold truncate max-w-full`}
              style={{ color: effectivePalette.primaryColor }}
            >
              {sampleNames}
            </div>
          </div>
        ) : compositionType === 'modular-card' ? (
          <div
            className="flex-1 rounded-lg border-2 p-1.5 grid grid-cols-12 gap-2 items-center min-h-0"
            style={{
              borderColor: compositionVariant === 'modular-deco' ? effectivePalette.accentColor : effectivePalette.borderColor,
              backgroundColor: effectivePalette.surfaceBg,
            }}
          >
            <div className="col-span-7 space-y-0.5">
              <div className="text-[6px] font-bold uppercase tracking-wider truncate" style={{ color: effectivePalette.accentColor }}>
                {sampleTitle}
              </div>
              <div className={`${headingFontClass} text-[11px] font-bold truncate`} style={{ color: effectivePalette.primaryColor }}>
                {sampleNames}
              </div>
              <div className="text-[6px] opacity-75 truncate">{sampleDate}</div>
            </div>
            <div className="col-span-5 h-full border overflow-hidden" style={photoContainerStyle}>
              <img src={portraitSrc} alt="" aria-hidden="true" className="w-full h-full object-cover" />
            </div>
          </div>
        ) : (
          /* Centered Invitation / Royal Architectural / Traditional Decorative */
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-1 min-h-0">
            <div className="w-12 h-11 border overflow-hidden shrink-0" style={photoContainerStyle}>
              <img
                src={compositionType === 'royal-architectural' ? venueSrc : portraitSrc}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover"
              />
            </div>
            <div
              className={`${headingFontClass} text-[11.5px] font-bold leading-tight truncate max-w-full`}
              style={{ color: effectivePalette.primaryColor }}
            >
              {sampleNames}
            </div>
            <div className="text-[6px] opacity-75 truncate max-w-full">
              {sampleTitle} · {sampleDate}
            </div>
          </div>
        )}

        {/* Bottom Realistic Mini Section Tiles Strip */}
        <div className="grid grid-cols-3 gap-1 shrink-0">
          {['Schedule', '42d · 11h', 'Wishlist'].map((tile, i) => (
            <div
              key={tile}
              className="py-0.5 px-1 rounded border text-[6px] font-semibold text-center truncate tabular-nums"
              style={{
                borderColor: effectivePalette.borderColor,
                backgroundColor: effectivePalette.surfaceBg,
                color: i === 1 ? effectivePalette.primaryColor : effectivePalette.textColor,
              }}
            >
              {tile}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

WebsiteDesignThumbnail.displayName = 'WebsiteDesignThumbnail';
