import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  EyeOff,
  Lock,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  type CreativeBlockPlacementSlot,
  type CreativeCustomBlock,
  type CreativeSelectionDescriptor,
  resolveCreativeSectionStyleProps,
  resolveCreativeTextStyleProps,
} from '../../utils/creativeStudioEngine';
import {
  HeroDecorativeDivider,
  HeroFramedPhoto,
} from '../HeroSvgMotifs';
import { CelebrationMonogramBadge } from '../CelebrationMonogramBadge';
import type { MonogramStyleId, WebsiteSectionId } from '../../data/shagunlyData';

export interface CreativeCustomBlockRendererProps {
  block?: CreativeCustomBlock;
  blocks?: CreativeCustomBlock[];
  slot?: CreativeBlockPlacementSlot;
  primaryColor: string;
  accentColor: string;
  canvasBg?: string;
  surfaceBg: string;
  textColor: string;
  borderColor: string;
  isDarkTheme?: boolean;
  headingFontClass?: string;
  bodyFontClass?: string;
  honoreeDisplayName?: string;
  defaultInitials?: string;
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
}

export const CreativeCustomBlockRenderer: React.FC<
  CreativeCustomBlockRendererProps
> = ({
  block: singleBlock,
  blocks,
  slot = 'after_hero',
  primaryColor,
  accentColor,
  surfaceBg,
  textColor,
  borderColor,
  isDarkTheme = false,
  headingFontClass = 'font-serif-luxury',
  bodyFontClass = 'font-sans',
  honoreeDisplayName = 'Celebration',
  defaultInitials = 'A & A',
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
      {visibleBlocks.map((block, idx) => {
        const isSelected =
          interactive &&
          (singleIsSelected ||
            selectedElementId === block.id ||
            selectedElementId === `block:${block.id}`);
        const containerProps = resolveCreativeSectionStyleProps(block.containerStyle);
        const textProps = resolveCreativeTextStyleProps(block.textStyle);
        const photoStyle = block.photoStyle;
        const resolvedFrameId = block.imageFrameId || photoStyle?.frameId;
        const resolvedBlockBg = block.backgroundColor || containerProps.inlineStyle.backgroundColor;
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
          if (onSelectBlock) {
            onSelectBlock(block.id);
          }
          if (onSelectElement) {
            onSelectElement({
              kind: 'block',
              id: block.id,
              elementId: `block:${block.id}`,
              label: block.label || 'Custom Block',
              blockId: block.id,
            });
          }
        };

        return (
          <section
            key={block.id}
            data-creative-block-id={block.id}
            data-creative-block-type={block.type}
            onClick={handleBlockClick}
            className={`relative transition-all duration-150 ${maxWidthClass} ${containerProps.className} ${
              interactive
                ? isSelected
                  ? 'ring-2 ring-[#782F40] ring-offset-2 rounded-2xl cursor-pointer'
                  : 'hover:ring-1 hover:ring-[#782F40]/45 rounded-2xl cursor-pointer'
                : ''
            } ${block.enabled === false ? 'opacity-50' : ''}`}
            style={{
              ...containerProps.inlineStyle,
              ...(resolvedBlockBg ? { backgroundColor: resolvedBlockBg } : {}),
            }}
          >
            {/* Interactive Canvas Floating Block Action Pill */}
            {interactive && isSelected && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute -top-3.5 right-3 z-30 inline-flex items-center gap-1 rounded-lg bg-[#782F40] px-2 py-1 text-[11px] font-semibold text-white shadow-md"
              >
                <span className="px-1">{block.label}</span>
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

            {/* 1. HEADING BLOCK */}
            {block.type === 'heading' && (
              <div className="py-4 px-4 text-center">
                {interactive && isSelected && !block.locked && onUpdateBlockText ? (
                  <input
                    type="text"
                    value={block.headingText || ''}
                    onChange={(e) =>
                      onUpdateBlockText(block.id, 'headingText', e.target.value)
                    }
                    aria-label="Edit Heading Block Text"
                    className={`w-full bg-transparent border-b border-dashed border-[#782F40]/60 focus:outline-none text-center ${headingFontClass} text-2xl sm:text-3xl font-semibold ${textProps.className}`}
                    style={{ color: block.textColor || primaryColor, ...textProps.inlineStyle }}
                  />
                ) : (
                  <h3
                    className={`${headingFontClass} text-2xl sm:text-3xl font-semibold ${textProps.className}`}
                    style={{ color: block.textColor || primaryColor, ...textProps.inlineStyle }}
                  >
                    {block.headingText || 'Celebration Heading'}
                  </h3>
                )}
              </div>
            )}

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

            {/* 12. SIMPLE DECORATIVE SHAPE BLOCK */}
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
          </section>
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
