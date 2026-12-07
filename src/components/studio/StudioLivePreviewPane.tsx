import React, { useState, useEffect, useRef } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import type { DemoWeddingData, WebsiteSectionId } from '../../data/shagunlyData';
import {
  DemoWeddingView,
  type DemoWeddingStudioCommand,
} from '../DemoWeddingView';
import {
  detectDefaultStudioPreviewDevice,
  type StudioPreviewDevice,
} from '../../utils/previewDeviceDetection';

export type { StudioPreviewDevice };

export interface StudioLivePreviewPaneProps {
  previewData: DemoWeddingData;
  activeStepLabel?: string;
  device?: StudioPreviewDevice;
  onChangeDevice?: (device: StudioPreviewDevice) => void;
  isAutoDeviceMode?: boolean;
  detectedDevice?: StudioPreviewDevice;
  onResetDeviceView?: () => void;
  studioCommand?: DemoWeddingStudioCommand | null;
  onSelectTheme?: (themeId: string) => void;
  onStudioSectionSelect?: (sectionId: WebsiteSectionId | 'hero') => void;
  onOpenFullScreen?: () => void;
  onToggleExpand?: () => void;
  isExpandedModal?: boolean;
  themeName?: string;
  urlSlugDisplay?: string;
  previewModeLabel?: string;
}

const TARGET_DEVICE_WIDTHS: Record<StudioPreviewDevice, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

const DEVICE_LABELS: Record<StudioPreviewDevice, string> = {
  desktop: 'Desktop View',
  tablet: 'Tablet View',
  mobile: 'Mobile View',
};

export const StudioLivePreviewPane: React.FC<StudioLivePreviewPaneProps> = ({
  previewData,
  activeStepLabel,
  device: controlledDevice,
  onChangeDevice,
  isAutoDeviceMode: controlledIsAutoMode,
  detectedDevice: controlledDetectedDevice,
  onResetDeviceView,
  studioCommand = null,
  onSelectTheme,
  onStudioSectionSelect,
  onOpenFullScreen,
  onToggleExpand,
  urlSlugDisplay,
  previewModeLabel = 'Live Interactive Preview',
}) => {
  const effectiveOpenFullScreen = onOpenFullScreen || onToggleExpand;
  const [internalAutoMode, setInternalAutoMode] = useState<boolean>(true);
  const [internalDevice, setInternalDevice] = useState<StudioPreviewDevice>(() =>
    controlledDevice || detectDefaultStudioPreviewDevice()
  );

  useEffect(() => {
    if (controlledDevice || !internalAutoMode || typeof window === 'undefined') return;
    const syncViewportDevice = () => {
      setInternalDevice(
        detectDefaultStudioPreviewDevice(window.innerWidth, window.innerHeight)
      );
    };
    syncViewportDevice();
    window.addEventListener('resize', syncViewportDevice, { passive: true });
    window.addEventListener('orientationchange', syncViewportDevice, { passive: true });
    return () => {
      window.removeEventListener('resize', syncViewportDevice);
      window.removeEventListener('orientationchange', syncViewportDevice);
    };
  }, [controlledDevice, internalAutoMode]);

  const device = controlledDevice || internalDevice;
  const isAutoDeviceMode =
    typeof controlledIsAutoMode === 'boolean' ? controlledIsAutoMode : internalAutoMode;
  const detectedDevice =
    controlledDetectedDevice || detectDefaultStudioPreviewDevice();

  const setDevice = (next: StudioPreviewDevice) => {
    setInternalAutoMode(false);
    setInternalDevice(next);
    onChangeDevice?.(next);
  };

  const handleResetDeviceView = () => {
    if (onResetDeviceView) {
      onResetDeviceView();
      return;
    }
    const autoDetected = detectDefaultStudioPreviewDevice();
    setInternalAutoMode(true);
    setInternalDevice(autoDetected);
    onChangeDevice?.(autoDetected);
  };

  // Zoom state: 'fit' dynamically calculates scale from container width; numeric overrides manual zoom
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [containerWidth, setContainerWidth] = useState<number>(640);
  const [innerHeight, setInnerHeight] = useState<number>(920);

  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const innerFrameRef = useRef<HTMLDivElement | null>(null);

  // Measure outer stage width for responsive "Fit" scaling
  useEffect(() => {
    const stageEl = stageScrollRef.current;
    if (!stageEl) return;

    const updateWidth = () => {
      const w = stageEl.clientWidth;
      if (w > 120) {
        setContainerWidth(w);
      }
    };

    updateWidth();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateWidth);
      observer.observe(stageEl);
    }
    window.addEventListener('resize', updateWidth, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, []);

  // Measure inner rendered website height so scaled wrapper reserves exact scroll height from header to footer
  useEffect(() => {
    const innerEl = innerFrameRef.current;
    if (!innerEl) return;

    const updateHeight = () => {
      const measuredOffset = innerEl.offsetHeight;
      const measuredScroll = innerEl.scrollHeight;
      const nextH = Math.max(measuredOffset, measuredScroll);
      if (nextH > 0) {
        setInnerHeight(nextH);
      }
    };

    updateHeight();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateHeight);
      resizeObserver.observe(innerEl);
    }

    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(updateHeight);
      mutationObserver.observe(innerEl, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }

    innerEl.addEventListener('load', updateHeight, true);
    const timerId = window.setTimeout(updateHeight, 120);

    return () => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      innerEl.removeEventListener('load', updateHeight, true);
      window.clearTimeout(timerId);
    };
  }, [previewData, device, studioCommand]);

  const targetWidth = TARGET_DEVICE_WIDTHS[device];
  const horizontalPaddingAllowance = 28;
  const availableWidth = Math.max(240, containerWidth - horizontalPaddingAllowance);

  const fitScale = Math.min(
    1,
    Math.max(0.32, Number((availableWidth / targetWidth).toFixed(3)))
  );

  const scale = zoomMode === 'fit' ? fitScale : zoomMode;
  const scaledWidthPx = Math.round(targetWidth * scale);
  const scaledHeightPx = Math.max(320, Math.ceil(innerHeight * scale));

  const adjustManualZoom = (delta: number) => {
    const current = zoomMode === 'fit' ? fitScale : zoomMode;
    const next = Math.min(1.15, Math.max(0.35, Number((current + delta).toFixed(2))));
    setZoomMode(next);
  };

  return (
    <div
      data-testid="studio-live-preview-pane"
      data-active-preview-device={device}
      data-auto-device-mode={isAutoDeviceMode ? 'true' : 'false'}
      className="flex flex-col flex-1 w-full h-full min-h-0 bg-[#EFE9DF]"
    >
      {/* Top Studio Preview Control Bar — Fixed at top of preview pane */}
      <div className="px-3.5 py-2.5 bg-white/95 backdrop-blur-md border-b border-[#E4D5C3] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#782F40]/10 text-[#782F40] text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            <span>{previewModeLabel}</span>
          </span>
          <span
            data-testid="studio-active-device-badge"
            className="text-[11px] font-semibold text-[#262626]/75 truncate"
          >
            {DEVICE_LABELS[device]}
            {isAutoDeviceMode ? ' (Auto)' : ''}
          </span>
          {activeStepLabel && (
            <span className="text-[11px] font-medium text-[#262626]/60 truncate hidden 2xl:inline">
              · {activeStepLabel}
            </span>
          )}
        </div>

        {/* Device Viewport Switcher + Reset to Device View + Zoom + Full Screen */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-xl bg-[#FAF7F2] p-0.5 border border-[#E4D5C3]"
            role="group"
            aria-label="Preview viewport device"
          >
            <button
              type="button"
              data-testid="studio-device-desktop"
              aria-pressed={device === 'desktop'}
              onClick={() => {
                setDevice('desktop');
                setZoomMode('fit');
              }}
              title="Desktop View (1280px)"
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                device === 'desktop'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-[#262626]/70 hover:text-[#262626]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              data-testid="studio-device-tablet"
              aria-pressed={device === 'tablet'}
              onClick={() => {
                setDevice('tablet');
                setZoomMode('fit');
              }}
              title="Tablet View (768px)"
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                device === 'tablet'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-[#262626]/70 hover:text-[#262626]'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tablet</span>
            </button>
            <button
              type="button"
              data-testid="studio-device-mobile"
              aria-pressed={device === 'mobile'}
              onClick={() => {
                setDevice('mobile');
                setZoomMode('fit');
              }}
              title="Mobile View (390px)"
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                device === 'mobile'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-[#262626]/70 hover:text-[#262626]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="studio-reset-device-view-btn"
            aria-pressed={isAutoDeviceMode}
            onClick={() => {
              handleResetDeviceView();
              setZoomMode('fit');
            }}
            title={`Reset to Device View (${DEVICE_LABELS[detectedDevice]})`}
            className={`px-2 py-1 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
              isAutoDeviceMode
                ? 'bg-[#FAF7F2] border-[#E4D5C3] text-[#262626]/65 hover:text-[#262626]'
                : 'bg-[#782F40]/10 border-[#782F40]/35 text-[#782F40] hover:bg-[#782F40] hover:text-white'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset to Device View</span>
          </button>

          {/* Zoom Controls */}
          <div className="hidden md:inline-flex items-center rounded-xl bg-[#FAF7F2] p-0.5 border border-[#E4D5C3]">
            <button
              type="button"
              onClick={() => adjustManualZoom(-0.1)}
              title="Zoom out"
              aria-label="Zoom out preview"
              className="p-1 rounded-lg text-[#262626]/70 hover:text-[#262626] hover:bg-white cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              title="Reset to Auto-Fit"
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                zoomMode === 'fit'
                  ? 'bg-white text-[#782F40] shadow-2xs'
                  : 'text-[#262626]/75 hover:bg-white'
              }`}
            >
              {zoomMode === 'fit' ? `Fit (${Math.round(scale * 100)}%)` : `${Math.round(scale * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => adjustManualZoom(0.1)}
              title="Zoom in"
              aria-label="Zoom in preview"
              className="p-1 rounded-lg text-[#262626]/70 hover:text-[#262626] hover:bg-white cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoomMode !== 'fit' && (
              <button
                type="button"
                onClick={() => setZoomMode('fit')}
                title="Reset fit"
                aria-label="Reset zoom to fit"
                className="p-1 rounded-lg text-[#782F40] hover:bg-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          {effectiveOpenFullScreen && (
            <button
              type="button"
              data-testid="studio-open-fullscreen-preview"
              onClick={effectiveOpenFullScreen}
              title="Open Full-Screen Preview"
              className="px-2.5 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white border border-[#E4D5C3] text-[#262626] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Full Screen</span>
            </button>
          )}
        </div>
      </div>

      {/* Independent Scrollable Live Preview Stage */}
      <div
        ref={stageScrollRef}
        data-studio-preview-stage="true"
        data-testid="studio-live-preview-scroll-stage"
        tabIndex={0}
        aria-label="Live celebration website preview"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-auto p-3 sm:p-4 overscroll-contain touch-pan-y focus:outline-none"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div
          data-testid="studio-live-preview-scaled-wrapper"
          className="mx-auto transition-[width] duration-200 relative shrink-0 overflow-hidden"
          style={{
            width: `${scaledWidthPx}px`,
            height: `${scaledHeightPx}px`,
          }}
        >
          <div
            ref={innerFrameRef}
            style={{
              width: `${targetWidth}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className={`bg-white shadow-xl transition-shadow ${
              device === 'mobile'
                ? 'rounded-[36px] border-[8px] border-[#262626] overflow-hidden'
                : device === 'tablet'
                ? 'rounded-[24px] border-[6px] border-[#262626] overflow-hidden'
                : 'rounded-2xl border border-[#D8C7B2] overflow-hidden'
            }`}
          >
            {/* Optional top browser chrome bar on desktop preview */}
            {device === 'desktop' && (
              <div className="px-4 py-2 bg-[#FAF7F2] border-b border-[#E4D5C3] flex items-center justify-between gap-3 text-xs text-[#262626]/65">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E57373]/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFB74D]/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#81C784]/70" />
                </div>
                <div className="px-3 py-0.5 rounded-md bg-white border border-[#E4D5C3] font-mono text-[11px] text-[#262626]/80 truncate max-w-md">
                  {urlSlugDisplay || `shagunshri.com/w/${previewData.slug || 'your-celebration'}`}
                </div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-[#782F40]">
                  Interactive Preview
                </div>
              </div>
            )}

            <DemoWeddingView
              demoData={previewData}
              isStudioPreview={true}
              studioViewport={device}
              studioScrollContainerRef={stageScrollRef}
              studioCommand={studioCommand}
              onOpenCreateStudio={() => undefined}
              onSelectTheme={onSelectTheme}
              onStudioSectionSelect={onStudioSectionSelect}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
