import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Copy,
  EyeOff,
  Lock,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  type CreativeBlockPlacementSlot,
  type CreativeBlockType,
  type CreativeCustomBlock,
  type CreativeSelectionDescriptor,
  type CreativeStudioDesignConfig,
  resolveCreativeSectionStyleProps,
  resolveCreativeTextStyleProps,
} from '../../utils/creativeStudioEngine';
import {
  HeroDecorativeDivider,
  HeroFramedPhoto,
} from '../HeroSvgMotifs';
import { CelebrationMonogramBadge } from '../CelebrationMonogramBadge';
import { CanvasInteractiveElement } from './CanvasInteractiveElement';
import type {
  CelebrationPhoto,
  MonogramStyleId,
  WebsiteSectionId,
} from '../../data/shagunlyData';

export interface CreativeCustomBlockRendererProps {
  block?: CreativeCustomBlock;
  blocks?: CreativeCustomBlock[];
  slot?: CreativeBlockPlacementSlot;
  creativeConfig?: CreativeStudioDesignConfig | null;
  studioViewport?: 'desktop' | 'tablet' | 'mobile';
  primaryColor: string;
  accentColor: string;
  canvasBg?: string;
  surfaceBg: string;
  textColor: string;
  borderColor: string;
  isDarkTheme?: boolean;
  headingFontClass?: string;
  bodyFontClass?: string;
  celebrationTitleDisplay?: string;
  celebrationDateDisplay?: string;
  honoreeDisplayName?: string;
  defaultInitials?: string;
  galleryPhotos?: CelebrationPhoto[];
  isInteractiveCanvas?: boolean;
  isStudioInteractive?: boolean;
  isCreativeCanvas?: boolean;
  isSelected?: boolean;
  selectedElementId?: string | null;
  onSelectElement?: (selection: CreativeSelectionDescriptor) => void;
  onSelectBlock?: (blockId: string) => void;
  onUpdateBlockText?: (
    blockId: string,
    field: 'headingText' | 'bodyText' | 'quoteAttribution' | 'buttonLabel',
    value: string
  ) => void;
  onMoveBlock?: (blockId: string, direction: -1 | 1) => void;
  onDuplicateBlock?: (blockId: string) => void;
  onToggleBlockVisibility?: (blockId: string) => void;
  onRemoveBlock?: (blockId: string) => void;
  onNavigateTargetSection?: (target: WebsiteSectionId | 'wishlist' | 'top') => void;
  onInsertBlockAtSlot?: (slot: CreativeBlockPlacementSlot) => void;
  renderFunctionalModule?: (
    moduleType: CreativeBlockType,
    block: CreativeCustomBlock
  ) => React.ReactNode;
}

const DecorativeGraphicSvg: React.FC<{
  variant?: CreativeCustomBlock['graphicVariant'];
  primaryColor: string;
  accentColor: string;
}> = ({ variant = 'kalash-crest', primaryColor, accentColor }) => {
  if (variant === 'diya-trio') {
    return (
      <svg viewBox="0 0 180 64" className="w-40 h-14 mx-auto" fill="none" aria-hidden="true">
        {[40, 90, 140].map((cx, i) => (
          <g key={cx}>
            <path
              d={`M${cx} ${i === 1 ? 10 : 14}C${cx + 5} 22 ${cx + 5} 30 ${cx} 34C${cx - 5} 30 ${cx - 5} 22 ${cx} ${i === 1 ? 10 : 14}Z`}
              fill={accentColor}
            />
            <path
              d={`M${cx - 16} 36C${cx - 12} 48 ${cx + 12} 48 ${cx + 16} 36H${cx - 16}Z`}
              fill={primaryColor}
            />
          </g>
        ))}
      </svg>
    );
  }
  if (variant === 'lotus-garland') {
    return (
      <svg viewBox="0 0 220 56" className="w-52 h-12 mx-auto" fill="none" aria-hidden="true">
        <path d="M14 14Q110 42 206 14" stroke={accentColor} strokeWidth="2" />
        {[52, 110, 168].map((cx) => (
          <g key={cx}>
            <path
              d={`M${cx} 22C${cx - 8} 32 ${cx - 5} 44 ${cx} 46C${cx + 5} 44 ${cx + 8} 32 ${cx} 22Z`}
              fill={primaryColor}
              fillOpacity="0.85"
            />
            <circle cx={cx} cy="22" r="3.5" fill={accentColor} />
          </g>
        ))}
      </svg>
    );
  }
  if (variant === 'paisley-arch' || variant === 'mandala-corner') {
    return (
      <svg viewBox="0 0 140 72" className="w-32 h-16 mx-auto" fill="none" aria-hidden="true">
        <circle cx="70" cy="36" r="26" stroke={accentColor} strokeWidth="1.8" strokeDasharray="4 4" />
        <circle cx="70" cy="36" r="16" stroke={primaryColor} strokeWidth="1.6" fill={accentColor} fillOpacity="0.12" />
        <path d="M70 12L76 30L94 36L76 42L70 60L64 42L46 36L64 30Z" fill={primaryColor} fillOpacity="0.75" />
      </svg>
    );
  }
  // kalash-crest
  return (
    <svg viewBox="0 0 120 72" className="w-28 h-16 mx-auto" fill="none" aria-hidden="true">
      <path d="M40 58H80" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
      <path
        d="M44 36C44 26 76 26 76 36C76 48 68 54 60 54C52 54 44 48 44 36Z"
        fill={primaryColor}
        fillOpacity="0.9"
        stroke={accentColor}
        strokeWidth="1.6"
      />
      <path d="M48 26C52 16 68 16 72 26Z" fill={accentColor} />
      <circle cx="60" cy="14" r="5" fill={primaryColor} stroke={accentColor} strokeWidth="1.4" />
    </svg>
  );
};

export const CreativeCustomBlockRenderer: React.FC<
  CreativeCustomBlockRendererProps
> = ({
  block: singleBlock,
  blocks,
  slot = 'after_hero',
  creativeConfig,
  studioViewport = 'desktop',
  primaryColor,
  accentColor,
  surfaceBg,
  textColor,
  borderColor,
  isDarkTheme = false,
  headingFontClass = 'font-serif-luxury',
  bodyFontClass = 'font-sans',
  celebrationTitleDisplay = 'Celebration',
  celebrationDateDisplay = 'February 2027',
  honoreeDisplayName = 'Celebration',
  defaultInitials = 'A & A',
  galleryPhotos = [],
  isInteractiveCanvas = false,
  isStudioInteractive = false,
  isCreativeCanvas = false,
  isSelected: singleIsSelected = false,
  selectedElementId = null,
  onSelectElement,
  onSelectBlock,
  onUpdateBlockText,
  onMoveBlock,
  onDuplicateBlock,
  onToggleBlockVisibility,
  onRemoveBlock,
  onNavigateTargetSection,
  onInsertBlockAtSlot,
  renderFunctionalModule,
}) => {
  const interactive = Boolean(isInteractiveCanvas || isStudioInteractive || isCreativeCanvas);
  const rawList: CreativeCustomBlock[] = singleBlock
    ? [singleBlock]
    : Array.isArray(blocks)
    ? blocks
    : [];
  const visibleBlocks = rawList.filter((b) => interactive || b.enabled !== false);

  if (visibleBlocks.length === 0 && !interactive) return null;

  return (
    <div
      data-testid={slot ? `custom-blocks-slot-${slot}` : undefined}
      className={singleBlock ? '' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-6'}
    >
      {visibleBlocks.map((block) => {
        const elementId = `block:${block.id}`;
        const isSelected =
          interactive &&
          (singleIsSelected ||
            selectedElementId === block.id ||
            selectedElementId === elementId);
        const containerProps = resolveCreativeSectionStyleProps(block.containerStyle);
        const textProps = resolveCreativeTextStyleProps(block.textStyle);
        const photoStyle = block.photoStyle;
        const resolvedFrameId = block.imageFrameId || photoStyle?.frameId;
        const resolvedBlockBg =
          block.backgroundColor || containerProps.inlineStyle.backgroundColor;
        const resolvedBlockTextCol = block.textColor || textColor;

        const maxWidthClass =
          (block.maxWidth || block.containerStyle?.maxWidth) === 'narrow'
            ? 'max-w-2xl mx-auto'
            : (block.maxWidth || block.containerStyle?.maxWidth) === 'wide'
            ? 'max-w-6xl mx-auto'
            : (block.maxWidth || block.containerStyle?.maxWidth) === 'full'
            ? 'w-full'
            : 'max-w-4xl mx-auto';

        const handleBlockClick = (e: React.MouseEvent) => {
          if (!interactive) return;
          e.stopPropagation();
          onSelectBlock?.(block.id);
          onSelectElement?.({
            kind: 'block',
            id: block.id,
            elementId,
            label: block.label || 'Custom Block',
            blockId: block.id,
          });
        };

        const effectiveZ =
          creativeConfig?.elementLayouts?.[elementId]?.zIndex ??
          creativeConfig?.layerMeta?.[elementId]?.zIndex ??
          block.zIndex ??
          10;

        const isModuleBlock =
          block.type === 'itinerary' ||
          block.type === 'location' ||
          block.type === 'rsvp' ||
          block.type === 'our_moments' ||
          block.type === 'digital_invitation' ||
          block.type === 'gift_wishlist' ||
          block.type === 'direct_shagun' ||
          block.type === 'guestbook' ||
          block.type === 'memories_book' ||
          block.type === 'footer';

        return (
          <CanvasInteractiveElement
            key={block.id}
            elementId={elementId}
            creativeConfigOverride={creativeConfig}
            viewportOverride={studioViewport}
            locked={Boolean(block.locked)}
            selection={{
              kind: 'block',
              id: block.id,
              elementId,
              label: block.label || 'Custom Block',
              blockId: block.id,
            }}
            style={{ zIndex: effectiveZ }}
            className={maxWidthClass}
          >
            <section
              data-creative-block-id={block.id}
              data-creative-block-type={block.type}
              onClick={handleBlockClick}
              className={`relative transition-all duration-150 ${containerProps.className} ${
                block.enabled === false ? 'opacity-50' : ''
              }`}
              style={{
                ...containerProps.inlineStyle,
                ...(resolvedBlockBg ? { backgroundColor: resolvedBlockBg } : {}),
                ...(typeof block.borderRadiusPx === 'number'
                  ? { borderRadius: `${block.borderRadiusPx}px` }
                  : {}),
                ...(typeof block.opacityPct === 'number'
                  ? { opacity: Math.max(0.15, Math.min(1, block.opacityPct / 100)) }
                  : {}),
              }}
            >
              {/* Interactive Canvas Block Quick Actions (Right side) */}
              {interactive && isSelected && (
                <div
                  data-canvas-ui="true"
                  onClick={(e) => e.stopPropagation()}
                  className="absolute -top-8 right-0 z-40 inline-flex items-center gap-1 rounded-lg bg-[#782F40] px-2 py-1 text-[10px] font-semibold text-white shadow-md"
                >
                  {block.locked && <Lock className="w-3 h-3 text-amber-200" />}
                  {!block.locked && (
                    <>
                      {onMoveBlock && (
                        <>
                          <button
                            type="button"
                            onClick={() => onMoveBlock(block.id, -1)}
                            title="Move Block Up"
                            className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveBlock(block.id, 1)}
                            title="Move Block Down"
                            className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      {onDuplicateBlock && (
                        <button
                          type="button"
                          onClick={() => onDuplicateBlock(block.id)}
                          title="Duplicate Block"
                          className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      )}
                      {onToggleBlockVisibility && (
                        <button
                          type="button"
                          onClick={() => onToggleBlockVisibility(block.id)}
                          title="Hide Block"
                          className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
                        >
                          <EyeOff className="w-3 h-3" />
                        </button>
                      )}
                      {onRemoveBlock && (
                        <button
                          type="button"
                          onClick={() => onRemoveBlock(block.id)}
                          title="Remove Block"
                          className="p-0.5 rounded hover:bg-red-500/80 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 1. HEADING / CELEBRATION NAME / HONOREE NAMES / DATE */}
              {(block.type === 'heading' ||
                block.type === 'celebration_name' ||
                block.type === 'honoree_names' ||
                block.type === 'celebration_date') && (() => {
                const defaultText =
                  block.type === 'celebration_name'
                    ? celebrationTitleDisplay
                    : block.type === 'honoree_names'
                    ? honoreeDisplayName
                    : block.type === 'celebration_date'
                    ? celebrationDateDisplay
                    : 'Celebration Heading';
                const displayVal = block.headingText?.trim()
                  ? block.headingText
                  : defaultText;
                const sizeDefault =
                  block.type === 'honoree_names'
                    ? 'text-4xl sm:text-5xl font-bold'
                    : block.type === 'celebration_name'
                    ? 'text-xs sm:text-sm font-bold uppercase tracking-[0.22em]'
                    : block.type === 'celebration_date'
                    ? 'text-sm sm:text-base font-semibold'
                    : 'text-2xl sm:text-3xl font-semibold';

                return (
                  <div className="py-3 px-4 text-center">
                    {interactive && isSelected && !block.locked && onUpdateBlockText ? (
                      <input
                        type="text"
                        value={block.headingText ?? defaultText}
                        onChange={(e) =>
                          onUpdateBlockText(block.id, 'headingText', e.target.value)
                        }
                        aria-label={`Edit ${block.label}`}
                        className={`w-full bg-transparent border-b border-dashed border-[#782F40]/60 focus:outline-none text-center ${
                          block.type === 'celebration_name' || block.type === 'celebration_date'
                            ? bodyFontClass
                            : headingFontClass
                        } ${sizeDefault} ${textProps.className}`}
                        style={{
                          color:
                            block.textColor ||
                            (block.type === 'honoree_names' ? textColor : primaryColor),
                          ...textProps.inlineStyle,
                        }}
                      />
                    ) : (
                      <h3
                        className={`${
                          block.type === 'celebration_name' || block.type === 'celebration_date'
                            ? bodyFontClass
                            : headingFontClass
                        } ${sizeDefault} ${textProps.className}`}
                        style={{
                          color:
                            block.textColor ||
                            (block.type === 'honoree_names' ? textColor : primaryColor),
                          ...textProps.inlineStyle,
                        }}
                      >
                        {displayVal}
                      </h3>
                    )}
                  </div>
                );
              })()}

              {/* 2. PARAGRAPH BLOCK */}
              {block.type === 'paragraph' && (
                <div className="py-3 px-4 max-w-2xl mx-auto">
                  {interactive && isSelected && !block.locked && onUpdateBlockText ? (
                    <textarea
                      rows={3}
                      value={block.bodyText || ''}
                      onChange={(e) =>
                        onUpdateBlockText(block.id, 'bodyText', e.target.value)
                      }
                      aria-label="Edit Paragraph Block Text"
                      className={`w-full bg-white/60 rounded-xl border border-dashed border-[#782F40]/60 p-3 focus:outline-none ${bodyFontClass} text-sm sm:text-base leading-relaxed ${textProps.className}`}
                      style={{ color: resolvedBlockTextCol, ...textProps.inlineStyle }}
                    />
                  ) : (
                    <p
                      className={`${bodyFontClass} text-sm sm:text-base leading-relaxed ${textProps.className}`}
                      style={{ color: resolvedBlockTextCol, ...textProps.inlineStyle }}
                    >
                      {block.bodyText}
                    </p>
                  )}
                </div>
              )}

              {/* 3. PHOTOGRAPH BLOCK */}
              {block.type === 'photograph' && (
                <div
                  className={`py-4 px-4 flex flex-col ${
                    photoStyle?.alignment === 'left'
                      ? 'items-start'
                      : photoStyle?.alignment === 'right'
                      ? 'items-end'
                      : 'items-center'
                  }`}
                >
                  <div
                    className={
                      photoStyle?.widthConstraint === 'compact'
                        ? 'w-full max-w-sm'
                        : photoStyle?.widthConstraint === 'wide'
                        ? 'w-full max-w-3xl'
                        : photoStyle?.widthConstraint === 'full'
                        ? 'w-full'
                        : 'w-full max-w-xl'
                    }
                    style={{
                      opacity:
                        typeof photoStyle?.opacityPct === 'number'
                          ? photoStyle.opacityPct / 100
                          : 1,
                    }}
                  >
                    {resolvedFrameId ? (
                      <HeroFramedPhoto
                        frameId={resolvedFrameId}
                        src={block.imageUrl || ''}
                        alt={block.imageAlt || block.headingText || 'Celebration photo'}
                        primaryColor={primaryColor}
                        accentColor={accentColor}
                        secondaryAccentColor={accentColor}
                      />
                    ) : (
                      <div
                        className={`overflow-hidden border ${
                          photoStyle?.borderRadius === 'full'
                            ? 'rounded-full'
                            : photoStyle?.borderRadius === 'none'
                            ? 'rounded-none'
                            : photoStyle?.borderRadius === 'sm'
                            ? 'rounded-md'
                            : photoStyle?.borderRadius === 'md'
                            ? 'rounded-xl'
                            : 'rounded-2xl'
                        } ${
                          photoStyle?.aspectRatio === '16:9'
                            ? 'aspect-video'
                            : photoStyle?.aspectRatio === '1:1'
                            ? 'aspect-square'
                            : photoStyle?.aspectRatio === '3:4'
                            ? 'aspect-[3/4]'
                            : 'aspect-[4/3]'
                        }`}
                        style={{ borderColor: photoStyle?.borderColor || borderColor }}
                      >
                        <img
                          src={block.imageUrl}
                          alt={block.imageAlt || block.headingText || 'Celebration photo'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300"
                          style={{
                            transform: `scale(${(photoStyle?.zoomPct || 100) / 100})`,
                            objectPosition:
                              photoStyle?.focalPoint === 'top'
                                ? 'center top'
                                : photoStyle?.focalPoint === 'bottom'
                                ? 'center bottom'
                                : photoStyle?.focalPoint === 'left'
                                ? 'left center'
                                : photoStyle?.focalPoint === 'right'
                                ? 'right center'
                                : 'center center',
                          }}
                        />
                      </div>
                    )}
                    {block.headingText && (
                      <p
                        className={`mt-2.5 text-xs font-medium text-center opacity-80 ${textProps.className}`}
                        style={{ color: resolvedBlockTextCol, ...textProps.inlineStyle }}
                      >
                        {block.headingText}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 3B. GALLERY BLOCK */}
              {block.type === 'gallery' && (
                <div className="py-5 px-4 space-y-4">
                  {block.headingText && (
                    <h4
                      className={`${headingFontClass} text-2xl sm:text-3xl font-semibold text-center ${textProps.className}`}
                      style={{ color: primaryColor, ...textProps.inlineStyle }}
                    >
                      {block.headingText}
                    </h4>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {(galleryPhotos.length > 0
                      ? galleryPhotos.slice(0, 6)
                      : [
                          {
                            id: 'g1',
                            url: block.imageUrl || '/src/assets/images/couple-hero.jpg',
                            caption: 'Celebration Highlight',
                            eventTag: 'Gallery',
                          },
                          {
                            id: 'g2',
                            url: block.imageUrl || '/src/assets/images/couple-portrait.jpg',
                            caption: 'Family Portraits',
                            eventTag: 'Gallery',
                          },
                          {
                            id: 'g3',
                            url: block.imageUrl || '/src/assets/images/palace-courtyard.jpg',
                            caption: 'Venue Moments',
                            eventTag: 'Gallery',
                          },
                        ]
                    ).map((ph) => (
                      <div
                        key={ph.id}
                        className="rounded-xl overflow-hidden border aspect-4/3"
                        style={{ borderColor, backgroundColor: surfaceBg }}
                      >
                        <img
                          src={ph.url}
                          alt={ph.caption || 'Gallery photo'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. PHOTO & TEXT COMBINATION BLOCK */}
              {block.type === 'photo_text' && (
                <div
                  className="p-5 sm:p-7 rounded-2xl border grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                  style={{
                    backgroundColor: block.backgroundColor || surfaceBg,
                    borderColor,
                  }}
                >
                  <div
                    className={`md:col-span-5 ${
                      block.photoLayout === 'image-right' ? 'md:order-2' : ''
                    }`}
                  >
                    <div
                      className="overflow-hidden rounded-xl border aspect-[4/3]"
                      style={{ borderColor }}
                    >
                      <img
                        src={block.imageUrl}
                        alt={block.imageAlt || block.headingText || 'Spotlight'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        style={{
                          transform: `scale(${(photoStyle?.zoomPct || 100) / 100})`,
                        }}
                      />
                    </div>
                  </div>
                  <div
                    className={`md:col-span-7 space-y-3 ${
                      block.photoLayout === 'image-right' ? 'md:order-1' : ''
                    }`}
                  >
                    {interactive && isSelected && !block.locked && onUpdateBlockText ? (
                      <>
                        <input
                          type="text"
                          value={block.headingText || ''}
                          onChange={(e) =>
                            onUpdateBlockText(block.id, 'headingText', e.target.value)
                          }
                          className={`w-full bg-transparent border-b border-dashed border-[#782F40]/60 focus:outline-none ${headingFontClass} text-2xl font-semibold`}
                          style={{ color: primaryColor }}
                        />
                        <textarea
                          rows={3}
                          value={block.bodyText || ''}
                          onChange={(e) =>
                            onUpdateBlockText(block.id, 'bodyText', e.target.value)
                          }
                          className={`w-full bg-white/60 rounded-lg border border-dashed border-[#782F40]/60 p-2.5 focus:outline-none ${bodyFontClass} text-sm leading-relaxed`}
                          style={{ color: resolvedBlockTextCol }}
                        />
                      </>
                    ) : (
                      <>
                        <h4
                          className={`${headingFontClass} text-2xl sm:text-3xl font-semibold ${textProps.className}`}
                          style={{ color: primaryColor, ...textProps.inlineStyle }}
                        >
                          {block.headingText}
                        </h4>
                        <p
                          className={`${bodyFontClass} text-sm sm:text-base leading-relaxed opacity-90`}
                          style={{ color: resolvedBlockTextCol }}
                        >
                          {block.bodyText}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 5. DECORATIVE DIVIDER BLOCK */}
              {block.type === 'decorative_divider' && (
                <div className="py-3 flex justify-center">
                  <HeroDecorativeDivider
                    dividerId={block.dividerId || 'hairline-gold'}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                    animated={false}
                  />
                </div>
              )}

              {/* 5B. DECORATIVE GRAPHIC BLOCK */}
              {block.type === 'decorative_graphic' && (
                <div className="py-4 px-4 text-center space-y-2">
                  <DecorativeGraphicSvg
                    variant={block.graphicVariant}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                  />
                  {block.headingText && (
                    <div
                      className={`${headingFontClass} text-sm font-semibold`}
                      style={{ color: primaryColor }}
                    >
                      {block.headingText}
                    </div>
                  )}
                </div>
              )}

              {/* 6. SPACER BLOCK */}
              {block.type === 'spacer' && (
                <div
                  style={{ height: `${block.spacerHeightPx || 48}px` }}
                  className={
                    interactive
                      ? 'border border-dashed border-[#B89A5E]/45 rounded-lg flex items-center justify-center text-[11px] text-[#782F40]/70'
                      : ''
                  }
                >
                  {interactive && <span>Spacer · {block.spacerHeightPx || 48}px</span>}
                </div>
              )}

              {/* 6B. CUSTOM CONTAINER BLOCK */}
              {block.type === 'container' && (
                <div
                  className="p-6 sm:p-8 rounded-2xl border space-y-3 text-center"
                  style={{
                    backgroundColor: block.backgroundColor || surfaceBg,
                    borderColor: block.borderColor || borderColor,
                    borderRadius:
                      typeof block.borderRadiusPx === 'number'
                        ? `${block.borderRadiusPx}px`
                        : undefined,
                  }}
                >
                  {interactive && isSelected && !block.locked && onUpdateBlockText ? (
                    <>
                      <input
                        type="text"
                        value={block.headingText || ''}
                        onChange={(e) =>
                          onUpdateBlockText(block.id, 'headingText', e.target.value)
                        }
                        className={`w-full bg-transparent border-b border-dashed border-[#782F40]/60 focus:outline-none text-center ${headingFontClass} text-2xl font-semibold`}
                        style={{ color: primaryColor }}
                      />
                      <textarea
                        rows={2}
                        value={block.bodyText || ''}
                        onChange={(e) =>
                          onUpdateBlockText(block.id, 'bodyText', e.target.value)
                        }
                        className={`w-full bg-white/60 rounded-lg border border-dashed border-[#782F40]/60 p-2 text-center ${bodyFontClass} text-sm`}
                        style={{ color: resolvedBlockTextCol }}
                      />
                    </>
                  ) : (
                    <>
                      {block.headingText && (
                        <h4
                          className={`${headingFontClass} text-2xl font-semibold ${textProps.className}`}
                          style={{ color: primaryColor, ...textProps.inlineStyle }}
                        >
                          {block.headingText}
                        </h4>
                      )}
                      {block.bodyText && (
                        <p
                          className={`${bodyFontClass} text-sm opacity-90 max-w-2xl mx-auto leading-relaxed`}
                          style={{ color: resolvedBlockTextCol }}
                        >
                          {block.bodyText}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 7. BUTTON BLOCK */}
              {block.type === 'button' && (
                <div className="py-4 px-4 text-center space-y-3">
                  {block.headingText && (
                    <div
                      className={`${headingFontClass} text-xl font-semibold`}
                      style={{ color: primaryColor }}
                    >
                      {block.headingText}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      if (interactive) {
                        handleBlockClick(e);
                        return;
                      }
                      if (onNavigateTargetSection && block.buttonTargetSection) {
                        onNavigateTargetSection(block.buttonTargetSection);
                      }
                    }}
                    className={`inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                      block.buttonStyle?.borderRadius === 'pill'
                        ? 'rounded-full'
                        : block.buttonStyle?.borderRadius === 'sharp'
                        ? 'rounded-none'
                        : 'rounded-xl'
                    } ${
                      block.buttonStyle?.paddingScale === 'sm'
                        ? 'px-4 py-2 text-xs'
                        : block.buttonStyle?.paddingScale === 'lg'
                        ? 'px-8 py-3.5 text-sm'
                        : 'px-6 py-2.5 text-xs sm:text-sm'
                    } font-semibold shadow-xs`}
                    style={{
                      backgroundColor:
                        block.buttonStyle?.backgroundColor || primaryColor,
                      color: block.buttonStyle?.textColor || '#FFFFFF',
                      borderColor: block.buttonStyle?.borderColor || accentColor,
                    }}
                  >
                    <span>{block.buttonLabel || 'Explore Section'}</span>
                  </button>
                </div>
              )}

              {/* 8 & 9. TWO-COLUMN & THREE-COLUMN CONTENT BLOCKS */}
              {(block.type === 'two_column' || block.type === 'three_column') && (
                <div className="py-4 px-2 space-y-4">
                  {block.headingText && (
                    <h4
                      className={`${headingFontClass} text-2xl sm:text-3xl font-semibold text-center ${textProps.className}`}
                      style={{ color: primaryColor, ...textProps.inlineStyle }}
                    >
                      {block.headingText}
                    </h4>
                  )}
                  <div
                    className={`grid grid-cols-1 ${
                      block.type === 'three_column'
                        ? 'md:grid-cols-3'
                        : 'md:grid-cols-2'
                    } gap-4`}
                  >
                    {(block.columns || []).map((col) => (
                      <div
                        key={col.id}
                        className="p-5 rounded-2xl border space-y-2"
                        style={{ backgroundColor: surfaceBg, borderColor }}
                      >
                        <h5
                          className={`${headingFontClass} text-xl font-semibold`}
                          style={{ color: primaryColor }}
                        >
                          {col.heading}
                        </h5>
                        <p
                          className={`${bodyFontClass} text-xs sm:text-sm leading-relaxed opacity-85`}
                          style={{ color: resolvedBlockTextCol }}
                        >
                          {col.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 10. QUOTE BLOCK */}
              {block.type === 'quote' && (
                <blockquote
                  className="p-6 sm:p-8 rounded-2xl border text-center max-w-2xl mx-auto space-y-3"
                  style={{
                    backgroundColor: block.backgroundColor || surfaceBg,
                    borderColor,
                  }}
                >
                  <p
                    className={`${headingFontClass} text-xl sm:text-2xl italic leading-relaxed ${textProps.className}`}
                    style={{ color: block.textColor || primaryColor, ...textProps.inlineStyle }}
                  >
                    {block.bodyText}
                  </p>
                  {block.quoteAttribution && (
                    <footer
                      className="text-xs font-semibold tracking-wide opacity-75"
                      style={{ color: resolvedBlockTextCol }}
                    >
                      — {block.quoteAttribution}
                    </footer>
                  )}
                </blockquote>
              )}

              {/* 11. PERSONALISED MONOGRAM BLOCK */}
              {block.type === 'monogram' && (
                <div className="py-5 flex flex-col items-center justify-center text-center space-y-2.5">
                  <CelebrationMonogramBadge
                    mode="monogram"
                    initials={block.monogramInitials || defaultInitials}
                    celebrationDisplayName={honoreeDisplayName}
                    monogramStyle={(block.monogramStyle as MonogramStyleId) || 'royal-crest'}
                    canUseCustomLogo={false}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                    surfaceBg={surfaceBg}
                    textColor={resolvedBlockTextCol}
                    isDarkTheme={isDarkTheme}
                    headingFontClass={headingFontClass}
                    size="lg"
                    showSecondaryTitleWithMonogram={false}
                  />
                  {block.headingText && (
                    <div
                      className={`${headingFontClass} text-lg font-semibold`}
                      style={{ color: primaryColor }}
                    >
                      {block.headingText}
                    </div>
                  )}
                </div>
              )}

              {/* 12. DECORATIVE SHAPE BLOCK */}
              {block.type === 'decorative_shape' && (
                <div className="py-4 px-4 flex justify-center">
                  <div
                    className={`p-6 sm:p-8 border text-center max-w-xl w-full space-y-2 ${
                      block.shapeVariant === 'arch-card'
                        ? 'rounded-t-[120px] rounded-b-2xl'
                        : block.shapeVariant === 'golden-pill-banner'
                        ? 'rounded-full px-10'
                        : 'rounded-2xl'
                    }`}
                    style={{
                      backgroundColor: block.backgroundColor || surfaceBg,
                      borderColor: accentColor,
                    }}
                  >
                    <div className="flex justify-center">
                      <Sparkles className="w-5 h-5" style={{ color: accentColor }} />
                    </div>
                    {block.headingText && (
                      <h4
                        className={`${headingFontClass} text-xl sm:text-2xl font-semibold`}
                        style={{ color: primaryColor }}
                      >
                        {block.headingText}
                      </h4>
                    )}
                    {block.bodyText && (
                      <p
                        className="text-xs sm:text-sm leading-relaxed opacity-85"
                        style={{ color: resolvedBlockTextCol }}
                      >
                        {block.bodyText}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 13. COUNTDOWN MODULE BLOCK */}
              {block.type === 'countdown' && (
                renderFunctionalModule ? (
                  renderFunctionalModule('countdown', block)
                ) : (
                  <div
                    className="rounded-2xl border p-5 flex items-center justify-between"
                    style={{ backgroundColor: surfaceBg, borderColor }}
                  >
                    <div className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: primaryColor }}>
                      <Clock className="w-4 h-4" />
                      <span>Celebration Countdown</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums">Days · Hours · Minutes</span>
                  </div>
                )
              )}

              {/* 14-23. PROTECTED & CELEBRATION FUNCTIONAL MODULES */}
              {isModuleBlock && (
                renderFunctionalModule ? (
                  renderFunctionalModule(block.type, block)
                ) : (
                  <div
                    className="rounded-2xl border p-6 text-center space-y-1.5"
                    style={{ backgroundColor: surfaceBg, borderColor }}
                  >
                    <div
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{ color: primaryColor }}
                    >
                      {block.label} Module
                    </div>
                    <p className="text-xs opacity-75">
                      Live {block.label} interactive module (connected to celebration data).
                    </p>
                  </div>
                )
              )}
            </section>
          </CanvasInteractiveElement>
        );
      })}

      {interactive && !singleBlock && (
        <div className="flex justify-center py-1">
          <button
            type="button"
            onClick={() => onInsertBlockAtSlot?.(slot)}
            className="px-3.5 py-1.5 rounded-full border border-dashed border-[#B89A5E] bg-[#FAF7F2]/90 hover:bg-[#782F40] hover:text-white text-[#782F40] text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>+ Add Custom Block</span>
          </button>
        </div>
      )}
    </div>
  );
};

