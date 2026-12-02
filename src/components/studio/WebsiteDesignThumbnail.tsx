import React from 'react';
import type { WebsiteDesignPresetSpec } from '../../data/websiteDesignPresets';

export interface WebsiteDesignThumbnailProps {
  preset: WebsiteDesignPresetSpec;
  sampleTitle?: string;
  sampleNames?: string;
  compact?: boolean;
  selected?: boolean;
}

/**
 * Miniature structural website wireframe + live visual preview showing the genuine
 * composition differences between the 30 designs (split-screen, collage, cinematic,
 * editorial magazine, architectural arch, timeline, gallery-first, minimal typography, etc.).
 */
export const WebsiteDesignThumbnail: React.FC<WebsiteDesignThumbnailProps> = ({
  preset,
  sampleTitle = 'Wedding Celebration',
  sampleNames = 'Aarav & Ananya',
  compact = false,
  selected = false,
}) => {
  const { palette, compositionType } = preset;
  const isArch =
    preset.heroPhotoFrameId === 'royal-arch' ||
    preset.heroPhotoFrameId === 'lotus-arch' ||
    preset.heroPhotoFrameId === 'palace-jharokha' ||
    preset.heroPhotoFrameId === 'shahi-signature-frame';
  const isOval = preset.heroPhotoFrameId === 'oval-portrait';

  const bgPreviewStyle: React.CSSProperties = {
    backgroundColor: palette.canvasBg,
    color: palette.textColor,
    backgroundImage: preset.backgroundConfig.gradientCss || undefined,
  };

  const photoMockStyle: React.CSSProperties = {
    background: `linear-gradient(135deg, ${palette.primaryColor}38 0%, ${palette.accentColor}52 100%)`,
    borderColor: palette.accentColor,
    borderRadius: isArch
      ? '999px 999px 8px 8px'
      : isOval
      ? '999px'
      : preset.buttonStyle === 'pill'
      ? '12px'
      : '4px',
  };

  return (
    <div
      data-testid={`design-thumbnail-${preset.id}`}
      data-composition={compositionType}
      className={`w-full rounded-xl border overflow-hidden select-none relative ${
        compact ? 'h-28' : 'h-36'
      } ${selected ? 'ring-2 ring-[#782F40]/40' : ''}`}
      style={{
        ...bgPreviewStyle,
        borderColor: selected ? '#782F40' : palette.borderColor,
      }}
    >
      {/* Top Miniature Header Chrome */}
      <div
        className="h-4 px-2 flex items-center justify-between border-b text-[7px] font-semibold"
        style={{
          borderColor: palette.borderColor,
          backgroundColor:
            preset.navStyle === 'dark-velvet'
              ? palette.surfaceBg
              : `${palette.surfaceBg}CC`,
        }}
      >
        <span className="truncate max-w-[65%]" style={{ color: palette.primaryColor }}>
          {sampleNames}
        </span>
        <div className="flex items-center gap-0.5">
          <span
            className="w-2.5 h-1 rounded-full opacity-55"
            style={{ backgroundColor: palette.textColor }}
          />
          <span
            className="w-2.5 h-1 rounded-full opacity-55"
            style={{ backgroundColor: palette.textColor }}
          />
        </div>
      </div>

      {/* Structural Composition Miniature Body */}
      <div className="p-2 h-[calc(100%-1rem)] flex flex-col justify-between gap-1.5">
        {compositionType === 'split-screen' ||
        compositionType === 'asymmetric-content' ? (
          <div className="grid grid-cols-12 gap-1.5 items-center flex-1 min-h-0">
            <div
              className={`col-span-7 space-y-1 ${
                compositionType === 'asymmetric-content' ? 'order-2 pl-1' : 'pr-1'
              }`}
            >
              <div
                className="text-[7px] font-bold uppercase tracking-wider truncate"
                style={{ color: palette.accentColor }}
              >
                {sampleTitle}
              </div>
              <div
                className="font-serif-luxury text-[11px] font-bold leading-tight truncate"
                style={{ color: palette.primaryColor }}
              >
                {sampleNames}
              </div>
              <div className="h-1 w-3/4 rounded opacity-30" style={{ backgroundColor: palette.textColor }} />
              <div
                className="inline-block px-1.5 py-0.5 text-[6px] font-bold text-white"
                style={{
                  backgroundColor: palette.primaryColor,
                  borderRadius: preset.buttonStyle === 'pill' ? '999px' : '3px',
                }}
              >
                Wishlist
              </div>
            </div>
            <div
              className={`col-span-5 h-full border ${
                compositionType === 'asymmetric-content' ? 'order-1' : ''
              }`}
              style={photoMockStyle}
            />
          </div>
        ) : compositionType === 'full-width-cinematic' ? (
          <div
            className="relative flex-1 rounded border flex flex-col items-center justify-center text-center px-2 overflow-hidden"
            style={{
              borderColor: palette.accentColor,
              background: `linear-gradient(180deg, ${palette.primaryColor}45 0%, ${palette.canvasBg}DD 100%)`,
            }}
          >
            <span
              className="text-[6px] uppercase tracking-widest"
              style={{ color: palette.accentColor }}
            >
              {sampleTitle}
            </span>
            <span
              className="font-serif-luxury text-xs font-bold leading-tight truncate max-w-full"
              style={{ color: palette.isDarkTheme ? palette.primaryColor : palette.textColor }}
            >
              {sampleNames}
            </span>
            <span
              className="mt-1 w-8 h-0.5 rounded-full"
              style={{ backgroundColor: palette.accentColor }}
            />
          </div>
        ) : compositionType === 'multi-photo-collage' ? (
          <div className="grid grid-cols-12 gap-1.5 flex-1 items-center min-h-0">
            <div className="col-span-6 space-y-1">
              <div className="text-[6px] uppercase font-bold" style={{ color: palette.accentColor }}>
                {sampleTitle}
              </div>
              <div className="font-serif-luxury text-[10px] font-bold truncate" style={{ color: palette.primaryColor }}>
                {sampleNames}
              </div>
              <div className="h-1 w-4/5 rounded opacity-25" style={{ backgroundColor: palette.textColor }} />
            </div>
            <div className="col-span-6 grid grid-cols-2 gap-1 h-full">
              <div className="border row-span-2" style={photoMockStyle} />
              <div className="border" style={photoMockStyle} />
              <div className="border" style={photoMockStyle} />
            </div>
          </div>
        ) : compositionType === 'editorial-magazine' ? (
          <div className="flex-1 flex flex-col justify-between gap-1">
            <div className="border-b pb-1 flex items-baseline justify-between" style={{ borderColor: palette.borderColor }}>
              <span className="font-serif-luxury text-[11px] font-bold truncate" style={{ color: palette.primaryColor }}>
                {sampleNames}
              </span>
              <span className="text-[6px] uppercase tracking-widest opacity-65">Issue</span>
            </div>
            <div className="grid grid-cols-3 gap-1 flex-1 min-h-0">
              <div className="col-span-2 border p-1 flex flex-col justify-between" style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceBg }}>
                <div className="h-1 w-full rounded opacity-30" style={{ backgroundColor: palette.textColor }} />
                <div className="h-1 w-2/3 rounded opacity-20" style={{ backgroundColor: palette.textColor }} />
              </div>
              <div className="col-span-1 border" style={photoMockStyle} />
            </div>
          </div>
        ) : compositionType === 'minimal-typography' ? (
          <div className="flex-1 flex flex-col justify-center gap-1 px-1">
            <div className="text-[6px] uppercase tracking-[0.2em] opacity-65">{sampleTitle}</div>
            <div className="font-serif-luxury text-sm font-bold leading-none truncate" style={{ color: palette.primaryColor }}>
              {sampleNames}
            </div>
            <div className="w-10 h-px mt-1" style={{ backgroundColor: palette.accentColor }} />
            <div className="h-1 w-3/5 rounded opacity-20 mt-0.5" style={{ backgroundColor: palette.textColor }} />
          </div>
        ) : compositionType === 'gallery-first' ? (
          <div className="flex-1 flex flex-col gap-1">
            <div className="text-center font-serif-luxury text-[10px] font-bold truncate" style={{ color: palette.primaryColor }}>
              {sampleNames}
            </div>
            <div className="grid grid-cols-4 gap-1 flex-1 min-h-0">
              <div className="border" style={photoMockStyle} />
              <div className="border" style={photoMockStyle} />
              <div className="border" style={photoMockStyle} />
              <div className="border" style={photoMockStyle} />
            </div>
          </div>
        ) : compositionType === 'timeline-celebration' ? (
          <div className="flex-1 flex flex-col justify-between gap-1">
            <div className="text-center font-serif-luxury text-[10px] font-bold truncate" style={{ color: palette.primaryColor }}>
              {sampleNames}
            </div>
            <div className="flex items-center justify-between px-2 relative">
              <div className="absolute left-3 right-3 h-px top-1/2 opacity-40" style={{ backgroundColor: palette.accentColor }} />
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className="w-2.5 h-2.5 rounded-full border relative z-10"
                  style={{ borderColor: palette.primaryColor, backgroundColor: palette.surfaceBg }}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1 h-4">
              {[1, 2, 3].map((box) => (
                <div key={box} className="rounded border" style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceBg }} />
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-1">
            {compositionType === 'traditional-decorative' && (
              <div className="w-16 h-1 rounded-full" style={{ backgroundColor: palette.accentColor }} />
            )}
            <div
              className="w-9 h-8 border"
              style={photoMockStyle}
            />
            <div
              className="font-serif-luxury text-[10px] font-bold leading-tight truncate max-w-full"
              style={{ color: palette.primaryColor }}
            >
              {sampleNames}
            </div>
            <div
              className="w-12 h-0.5 rounded-full opacity-75"
              style={{ backgroundColor: palette.accentColor }}
            />
          </div>
        )}

        {/* Bottom Mini Section Tiles Strip */}
        <div className="grid grid-cols-3 gap-1 shrink-0">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-2.5 rounded border"
              style={{
                borderColor: palette.borderColor,
                backgroundColor: palette.surfaceBg,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
