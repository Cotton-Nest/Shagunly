import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { WebsiteDesignPresetSpec } from '../../data/websiteDesignPresets';
import {
  ALL_WEBSITE_THEMES,
  resolveWebsiteThemeSpec,
  type WebsiteThemeExtendedSpec,
} from '../../data/websiteThemes';
import {
  SHAGUNLY_IMAGES,
  type DemoWeddingData,
} from '../../data/shagunlyData';
import { isThemeCompatibleWithPreset } from '../../utils/designThemeCompatibility';
import { buildCanonicalDesignPreviewData } from '../../utils/studioWizardModel';
import { DemoWeddingView } from '../DemoWeddingView';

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

const THUMBNAIL_VIRTUAL_WIDTH = 1280;
const NOOP_OPEN_STUDIO = () => {};

/**
 * Shared Canonical Renderer Thumbnail:
 * Uses buildCanonicalDesignPreviewData + <DemoWeddingView /> at 1280px virtual desktop width
 * scaled into the card viewport so every template card in Design & Theme selection
 * uses the exact same canonical configuration and renderer as the live preview,
 * full-screen preview, saved drafts, and published websites.
 */
export const WebsiteDesignThumbnail: React.FC<WebsiteDesignThumbnailProps> = React.memo(({
  preset,
  activeTheme,
  heroImage,
  coupleImage,
  sampleTitle = 'Wedding Celebration',
  sampleNames = 'Kabir Oberoi & Meera Rathore',
  sampleDate = '18 December 2027',
  sampleCity = 'Jodhpur, Rajasthan',
  compact = false,
  selected = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(() => (compact ? 0.2 : 0.24));
  const [isVisible, setIsVisible] = useState<boolean>(
    () => selected || preset.orderIndex <= 12
  );

  useEffect(() => {
    if (selected) {
      setIsVisible(true);
      return;
    }
    const node = containerRef.current;
    if (!node || isVisible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            io.disconnect();
            break;
          }
        }
      },
      { rootMargin: '420px' }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [selected, isVisible]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const updateScale = () => {
      const w = node.clientWidth;
      if (w > 0) {
        setScale(w / THUMBNAIL_VIRTUAL_WIDTH);
      }
    };
    updateScale();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateScale);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isThemeCompatible = activeTheme
    ? isThemeCompatibleWithPreset(preset, activeTheme)
    : false;

  const effectiveThemeSpec = useMemo(() => {
    if (activeTheme && isThemeCompatible) {
      return activeTheme;
    }
    return resolveWebsiteThemeSpec(preset.recommendedThemeId, ALL_WEBSITE_THEMES);
  }, [activeTheme, isThemeCompatible, preset.recommendedThemeId]);

  const effectiveBorderColor = effectiveThemeSpec.borderColor || preset.palette.borderColor;
  const effectiveCanvasBg = effectiveThemeSpec.canvasBg || preset.palette.canvasBg;

  const thumbnailDemoData = useMemo<DemoWeddingData>(() => {
    const canonical = buildCanonicalDesignPreviewData({
      preset,
      activeThemePalette: {
        themeId: effectiveThemeSpec.id,
        primaryColor: effectiveThemeSpec.primaryColor,
        accentColor: effectiveThemeSpec.accentColor,
        secondaryAccentColor:
          effectiveThemeSpec.secondaryAccentColor || effectiveThemeSpec.accentColor,
        canvasBg: effectiveCanvasBg,
        surfaceBg: effectiveThemeSpec.surfaceBg,
        textColor: effectiveThemeSpec.textColor,
        borderColor: effectiveBorderColor,
        isDarkTheme: effectiveThemeSpec.isDarkTheme,
      },
    });

    const coverUrl =
      heroImage || coupleImage || canonical.heroImage || SHAGUNLY_IMAGES.demoCouple;
    const parts = sampleNames
      .split(/\s*&\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    const partnerOne = parts[0] || canonical.partnerOne;
    const partnerTwo = parts[1] ?? canonical.partnerTwo;

    return {
      ...canonical,
      id: `thumb_${preset.id}`,
      slug: `preview-${preset.id}`,
      partnerOne,
      partnerTwo,
      coupleNames: sampleNames || canonical.coupleNames,
      weddingDate: sampleDate || canonical.weddingDate,
      city: sampleCity || canonical.city,
      heroImage: coverUrl,
      coupleImage: coverUrl,
      partnerOneImage: coverUrl,
      themeConfig: {
        ...canonical.themeConfig!,
        celebrationTitle: sampleTitle || canonical.themeConfig?.celebrationTitle,
        animationsEnabled: false,
        animationId: 'none',
      },
    };
  }, [
    preset,
    effectiveThemeSpec,
    effectiveCanvasBg,
    effectiveBorderColor,
    heroImage,
    coupleImage,
    sampleTitle,
    sampleNames,
    sampleDate,
    sampleCity,
  ]);

  return (
    <div
      ref={containerRef}
      data-testid={`design-thumbnail-${preset.id}`}
      data-design-preset={preset.id}
      data-composition={preset.compositionType}
      data-composition-variant={preset.compositionVariant || ''}
      data-website-layout={preset.websiteLayout}
      data-backdrop-style={preset.backgroundConfig.styleType}
      data-nav-style={preset.navStyle}
      className={`w-full rounded-xl border overflow-hidden select-none relative transition-colors ${
        compact ? 'aspect-[16/9]' : 'aspect-[16/10]'
      } ${selected ? 'ring-2 ring-[#782F40]/40' : ''}`}
      style={{
        backgroundColor: effectiveCanvasBg,
        borderColor: selected ? '#782F40' : effectiveBorderColor,
      }}
    >
      {isVisible && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none origin-top-left"
          style={{
            width: `${THUMBNAIL_VIRTUAL_WIDTH}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <DemoWeddingView
            demoData={thumbnailDemoData}
            isStudioPreview={true}
            isThumbnailPreview={true}
            studioViewport="desktop"
            hideStudioStatusStrip={true}
            onOpenCreateStudio={NOOP_OPEN_STUDIO}
          />
        </div>
      )}
    </div>
  );
});

WebsiteDesignThumbnail.displayName = 'WebsiteDesignThumbnail';
