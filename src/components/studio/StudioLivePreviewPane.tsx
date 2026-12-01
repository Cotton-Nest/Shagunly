import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Smartphone,
  Tablet,
  Monitor,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Scan,
} from 'lucide-react';
import {
  resolveWeddingTheme,
  type DemoWeddingData,
  type WebsiteSectionId,
} from '../../data/shagunlyData';
import { getCelebrationProfile } from '../../data/celebrationProfiles';
import { resolveCelebrationBrowserMetadata } from '../../utils/celebrationBrandingEngine';
import { DemoWeddingView, type DemoWeddingStudioCommand } from '../DemoWeddingView';

export type StudioPreviewDevice = 'mobile' | 'tablet' | 'desktop';

const DEVICE_DIMENSIONS: Record<StudioPreviewDevice, { width: number; label: string }> = {
  mobile: { width: 390, label: 'Mobile (390px)' },
  tablet: { width: 768, label: 'Tablet (768px)' },
  desktop: { width: 1280, label: 'Desktop (1280px)' },
};

interface StudioLivePreviewPaneProps {
  previewData: DemoWeddingData;
  device: StudioPreviewDevice;
  onChangeDevice: (device: StudioPreviewDevice) => void;
  isExpandedModal?: boolean;
  onToggleExpand?: () => void;
  mobileBackToEditor?: () => void;
  studioCommand: DemoWeddingStudioCommand | null;
  onStudioSectionSelect?: (sectionId: WebsiteSectionId | 'hero') => void;
  onOpenCreateStudio?: () => void;
  themeName: string;
  urlSlugDisplay: string;
}

export const StudioLivePreviewPane: React.FC<StudioLivePreviewPaneProps> = ({
  previewData,
  device,
  onChangeDevice,
  isExpandedModal = false,
  onToggleExpand,
  mobileBackToEditor,
  studioCommand,
  onStudioSectionSelect,
  onOpenCreateStudio,
  themeName,
  urlSlugDisplay,
}) => {
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const innerFrameRef = useRef<HTMLDivElement | null>(null);

  const [stageWidth, setStageWidth] = useState<number>(580);
  const [innerHeight, setInnerHeight] = useState<number>(900);
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [manualScale, setManualScale] = useState<number>(1);

  const targetWidth = DEVICE_DIMENSIONS[device].width;

  const previewBrowserMeta = useMemo(() => {
    const resolvedTheme = resolveWeddingTheme(previewData.themeId);
    const prof = getCelebrationProfile(previewData.celebrationCategory);
    return resolveCelebrationBrowserMetadata({
      coupleNames: previewData.coupleNames,
      partnerOne: previewData.partnerOne,
      partnerTwo: previewData.partnerTwo,
      celebrationCategory: previewData.celebrationCategory,
      celebrationTitle: previewData.themeConfig?.celebrationTitle,
      weddingDate: previewData.weddingDate,
      city: previewData.city,
      venue: previewData.venue,
      welcomeNote: previewData.welcomeNote,
      heroImage: previewData.heroImage,
      slug: previewData.slug,
      routePrefix: prof.slug === 'wedding' ? 'w' : 'c',
      visibility: previewData.privacy?.visibility,
      publicationStatus: previewData.publicationStatus,
      hideVenue: previewData.privacy?.hideVenue,
      themePrimaryColor: previewData.themeConfig?.primaryColor || resolvedTheme.primaryColor,
      themeAccentColor: previewData.themeConfig?.accentColor || resolvedTheme.accentColor,
      themeSurfaceBg: resolvedTheme.surfaceBg,
      isDarkTheme: resolvedTheme.isDarkTheme,
      websiteIdentity: previewData.themeConfig?.websiteIdentity,
      canUseCustomHeaderLogo: true,
      canUseCoutureMonogramStyles: true,
    });
  }, [previewData]);

  // Reset to Fit to Screen smoothly when switching viewport devices
  useEffect(() => {
    setZoomMode('fit');
  }, [device]);

  // Measure outer stage width for proportional Fit-to-Screen scaling
  useEffect(() => {
    const stageEl = stageScrollRef.current;
    if (!stageEl || typeof ResizeObserver === 'undefined') return;
    const updateWidth = () => {
      const nextWidth = stageEl.clientWidth;
      if (nextWidth > 0) setStageWidth(nextWidth);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [isExpandedModal]);

  // Measure unscaled rendered preview height so transformed container scrolls properly
  useEffect(() => {
    const innerEl = innerFrameRef.current;
    if (!innerEl || typeof ResizeObserver === 'undefined') return;
    const updateHeight = () => {
      const nextH = innerEl.offsetHeight;
      if (nextH > 0) setInnerHeight(nextH);
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(innerEl);
    return () => ro.disconnect();
  }, [previewData, device]);

  const horizontalGutter = mobileBackToEditor ? 16 : 32;
  const availableStageWidth = Math.max(240, stageWidth - horizontalGutter);
  const fitScale = Math.min(1, Number((availableStageWidth / targetWidth).toFixed(3)));
  const activeScale =
    zoomMode === 'fit'
      ? fitScale
      : Math.max(0.3, Math.min(1.25, manualScale));

  const scaledWidthPx = Math.round(targetWidth * activeScale);
  const scaledHeightPx = Math.round(innerHeight * activeScale);
  const zoomPercent = Math.round(activeScale * 100);

  const handleZoomOut = () => {
    const base = zoomMode === 'fit' ? fitScale : manualScale;
    setZoomMode('manual');
    setManualScale(Math.max(0.3, Number((base - 0.1).toFixed(2))));
  };

  const handleZoomIn = () => {
    const base = zoomMode === 'fit' ? fitScale : manualScale;
    setZoomMode('manual');
    setManualScale(Math.min(1.25, Number((base + 0.1).toFixed(2))));
  };

  const handleFitToScreen = () => {
    setZoomMode('fit');
  };

  return (
    <div className="flex flex-col h-full bg-[#EFE9DF] select-none">
      {/* Compact Live Preview Toolbar */}
      <div className="px-3 py-2 bg-[#FAF7F2] border-b border-[#E4D5C3] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {mobileBackToEditor && (
            <button
              type="button"
              onClick={mobileBackToEditor}
              className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Editor</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#262626] whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse shrink-0" />
            <span>Live Preview</span>
          </div>
          <span className="text-[11px] text-[#262626]/65 truncate hidden xl:inline">
            · {themeName} · <code className="font-mono">{urlSlugDisplay}</code>
          </span>
        </div>

        {/* Device Switcher & Zoom Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div
            role="group"
            aria-label="Preview Device Viewport"
            className="inline-flex items-center bg-white border border-[#E4D5C3] rounded-lg p-0.5"
          >
            {(
              [
                { id: 'mobile', label: 'Mobile', Icon: Smartphone },
                { id: 'tablet', label: 'Tablet', Icon: Tablet },
                { id: 'desktop', label: 'Desktop', Icon: Monitor },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = device === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeDevice(id)}
                  aria-label={`${label} preview`}
                  title={DEVICE_DIMENSIONS[id].label}
                  className={`p-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#782F40] text-white'
                      : 'text-[#262626]/70 hover:text-[#262626]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center bg-white border border-[#E4D5C3] rounded-lg p-0.5 text-[11px] font-semibold tabular-nums">
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out preview"
              title="Zoom Out"
              className="p-1.5 rounded hover:bg-[#FAF7F2] text-[#262626]/80 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 min-w-[42px] text-center text-[#262626]">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in preview"
              title="Zoom In"
              className="p-1.5 rounded hover:bg-[#FAF7F2] text-[#262626]/80 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              title="Fit to Screen"
              className={`px-2 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                zoomMode === 'fit'
                  ? 'bg-[#FAF7F2] text-[#782F40]'
                  : 'text-[#262626]/75 hover:bg-[#FAF7F2]'
              }`}
            >
              <Scan className="w-3 h-3" />
              <span className="hidden md:inline">Fit</span>
            </button>
          </div>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={isExpandedModal ? 'Collapse preview' : 'Expand preview'}
              title={isExpandedModal ? 'Collapse Preview' : 'Expand Preview'}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#782F40] text-[#262626] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {isExpandedModal ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-[#782F40]" />
                  <span className="hidden sm:inline">Collapse</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[#782F40]" />
                  <span className="hidden sm:inline">Expand</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Independent Scrollable Live Preview Stage */}
      <div
        ref={stageScrollRef}
        data-studio-preview-stage="true"
        className="flex-1 overflow-y-auto overflow-x-auto p-3 sm:p-4 select-text"
      >
        <div
          className="mx-auto rounded-2xl overflow-hidden border border-[#D4C3AD] shadow-md bg-white transition-all duration-150"
          style={{
            width: `${scaledWidthPx}px`,
            height: `${scaledHeightPx}px`,
          }}
        >
          <div
            ref={innerFrameRef}
            style={{
              width: `${targetWidth}px`,
              transform: `scale(${activeScale})`,
              transformOrigin: 'top left',
            }}
          >
            {/* Subtle Browser Tab & Address Header */}
            <div className="px-3.5 py-1.5 bg-[#FAF7F2] border-b border-[#E4D5C3] flex items-center justify-between gap-2 text-[11px] text-[#262626]/70">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={previewBrowserMeta.faviconHref}
                  alt="Celebration favicon preview"
                  className="w-3.5 h-3.5 rounded-xs shrink-0"
                />
                <span className="font-semibold text-[#262626] truncate">
                  {previewBrowserMeta.title}
                </span>
                <span className="font-mono text-[#782F40] truncate hidden sm:inline">
                  · {urlSlugDisplay}
                </span>
              </div>
              <span className="shrink-0 ml-2">
                {DEVICE_DIMENSIONS[device].label}
              </span>
            </div>

            <DemoWeddingView
              demoData={previewData}
              isStudioPreview={true}
              studioViewport={device}
              hideStudioStatusStrip={true}
              studioCommand={studioCommand}
              onStudioSectionSelect={onStudioSectionSelect}
              studioScrollContainerRef={stageScrollRef}
              onOpenCreateStudio={onOpenCreateStudio || (() => {})}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
