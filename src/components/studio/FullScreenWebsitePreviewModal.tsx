import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Monitor,
  Tablet,
  Smartphone,
  ArrowLeft,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import type { DemoWeddingData } from '../../data/shagunlyData';
import {
  DemoWeddingView,
  type DemoWeddingStudioCommand,
} from '../DemoWeddingView';
import {
  detectDefaultStudioPreviewDevice,
  type StudioPreviewDevice,
} from '../../utils/previewDeviceDetection';

export interface FullScreenWebsitePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewData: DemoWeddingData;
  device?: StudioPreviewDevice;
  onChangeDevice?: (device: StudioPreviewDevice) => void;
  isAutoDeviceMode?: boolean;
  detectedDevice?: StudioPreviewDevice;
  onResetDeviceView?: () => void;
  studioCommand?: DemoWeddingStudioCommand | null;
  previewModeLabel?: string;
  onPublishAction?: () => void;
  publishButtonLabel?: string;
}

const DEVICE_LABELS: Record<StudioPreviewDevice, string> = {
  desktop: 'Desktop View',
  tablet: 'Tablet View',
  mobile: 'Mobile View',
};

export const FullScreenWebsitePreviewModal: React.FC<
  FullScreenWebsitePreviewModalProps
> = ({
  isOpen,
  onClose,
  previewData,
  device: controlledDevice,
  onChangeDevice,
  isAutoDeviceMode: controlledIsAutoMode,
  detectedDevice: controlledDetectedDevice,
  onResetDeviceView,
  studioCommand = null,
  previewModeLabel = 'Live Draft Preview',
  onPublishAction,
  publishButtonLabel,
}) => {
  const [internalAutoMode, setInternalAutoMode] = useState<boolean>(true);
  const [internalDevice, setInternalDevice] = useState<StudioPreviewDevice>(
    () => controlledDevice || detectDefaultStudioPreviewDevice()
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const scaledFrameRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [scaledContentHeight, setScaledContentHeight] = useState<number>(0);

  useEffect(() => {
    if (controlledDevice) {
      setInternalDevice(controlledDevice);
    }
  }, [controlledDevice]);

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

  const activeDevice = controlledDevice || internalDevice;
  const isAutoDeviceMode =
    typeof controlledIsAutoMode === 'boolean' ? controlledIsAutoMode : internalAutoMode;
  const detectedDevice =
    controlledDetectedDevice || detectDefaultStudioPreviewDevice();

  const handleSelectDevice = (next: StudioPreviewDevice) => {
    setInternalAutoMode(false);
    setInternalDevice(next);
    onChangeDevice?.(next);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleResetDeviceView = () => {
    if (onResetDeviceView) {
      onResetDeviceView();
    } else {
      const autoDetected = detectDefaultStudioPreviewDevice();
      setInternalAutoMode(true);
      setInternalDevice(autoDetected);
      onChangeDevice?.(autoDetected);
    }
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // Measure available stage width so wider device presets (e.g. Desktop 1280px or Tablet 768px
  // previewed on a 320px-430px phone) scale down proportionally without horizontal clipping
  useEffect(() => {
    if (!isOpen) return;
    const updateStageSize = () => {
      const el = stageWrapperRef.current;
      const w = el?.clientWidth || window.innerWidth || 1280;
      setStageWidth(w);
    };
    updateStageSize();
    window.addEventListener('resize', updateStageSize, { passive: true });
    window.addEventListener('orientationchange', updateStageSize, { passive: true });
    return () => {
      window.removeEventListener('resize', updateStageSize);
      window.removeEventListener('orientationchange', updateStageSize);
    };
  }, [isOpen]);

  // Determine whether virtual downscaling is needed (only when viewing a wider device preset on a narrower screen)
  const targetVirtualWidth =
    activeDevice === 'desktop' ? 1280 : activeDevice === 'tablet' ? 768 : 390;
  const horizontalPadding = activeDevice === 'desktop' ? 0 : 16;
  const availableW = Math.max(280, stageWidth - horizontalPadding);
  const needsVirtualScale =
    (activeDevice === 'desktop' && stageWidth < 1024) ||
    (activeDevice === 'tablet' && stageWidth < 740);
  const virtualScale = needsVirtualScale
    ? Math.max(0.22, Number((availableW / targetVirtualWidth).toFixed(4)))
    : 1;

  // Measure unscaled height of virtually scaled preview so its scroll container reserves exact height from header to footer
  useEffect(() => {
    if (!isOpen || !needsVirtualScale) {
      setScaledContentHeight(0);
      return;
    }
    const el = scaledFrameRef.current;
    if (!el) return;

    const measure = () => {
      const rawHeight = Math.max(el.scrollHeight, el.offsetHeight);
      if (rawHeight > 0) {
        setScaledContentHeight(Math.max(320, Math.ceil(rawHeight * virtualScale)));
      }
    };

    measure();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(el);
    }

    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(measure);
      mutationObserver.observe(el, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }

    el.addEventListener('load', measure, true);
    const timer = window.setTimeout(measure, 150);

    return () => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      el.removeEventListener('load', measure, true);
      window.clearTimeout(timer);
    };
  }, [isOpen, needsVirtualScale, virtualScale, activeDevice, previewData]);

  // Escape key & background scroll lock while full-screen preview is open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Celebration Website Preview"
      data-testid="fullscreen-website-preview-modal"
      data-active-preview-device={activeDevice}
      data-auto-device-mode={isAutoDeviceMode ? 'true' : 'false'}
      className="fixed inset-0 z-[120] bg-[#181214] flex flex-col overflow-hidden"
    >
      {/* Top Floating Preview Control Bar — Fixed at top while website scrolls underneath */}
      <header className="px-3 sm:px-6 py-2.5 bg-[#221A1C] text-white border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            data-testid="fullscreen-preview-back-btn"
            onClick={onClose}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Editor</span>
          </button>

          <div className="hidden md:flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>{previewModeLabel}</span>
            </span>
            <span
              data-testid="fullscreen-active-device-badge"
              className="text-xs text-white/80 font-medium truncate"
            >
              {DEVICE_LABELS[activeDevice]}
              {isAutoDeviceMode ? ' (Auto)' : ''}
            </span>
            <span className="text-xs text-white/60 font-mono truncate max-w-xs hidden lg:inline">
              · shagunshri.com/w/{previewData.slug || 'your-celebration'}
            </span>
          </div>
        </div>

        {/* Center Device Switcher + Reset to Device View */}
        <div className="flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-xl bg-white/10 p-0.5 border border-white/15"
            role="group"
            aria-label="Full-screen preview device size"
          >
            <button
              type="button"
              data-testid="fullscreen-device-desktop"
              aria-pressed={activeDevice === 'desktop'}
              onClick={() => handleSelectDevice('desktop')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeDevice === 'desktop'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              data-testid="fullscreen-device-tablet"
              aria-pressed={activeDevice === 'tablet'}
              onClick={() => handleSelectDevice('tablet')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeDevice === 'tablet'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tablet</span>
            </button>
            <button
              type="button"
              data-testid="fullscreen-device-mobile"
              aria-pressed={activeDevice === 'mobile'}
              onClick={() => handleSelectDevice('mobile')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeDevice === 'mobile'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="fullscreen-reset-device-view-btn"
            aria-pressed={isAutoDeviceMode}
            onClick={handleResetDeviceView}
            title={`Reset to Device View (${DEVICE_LABELS[detectedDevice]})`}
            className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isAutoDeviceMode
                ? 'bg-white/5 border-white/15 text-white/70 hover:text-white hover:bg-white/10'
                : 'bg-[#B89A5E]/20 border-[#B89A5E]/50 text-[#F3E5AB] hover:bg-[#B89A5E]/35'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset to Device View</span>
            <span className="sm:hidden">Auto</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {onPublishAction && publishButtonLabel && (
            <button
              type="button"
              onClick={onPublishAction}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer transition-colors hidden sm:inline-flex items-center gap-1.5"
            >
              <span>{publishButtonLabel}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="fullscreen-preview-close-btn"
            onClick={onClose}
            aria-label="Close full-screen preview"
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Close Preview</span>
          </button>
        </div>
      </header>

      {/* Main Full-Height Scrollable Preview Stage (standard block scroll container so children never flex-shrink) */}
      <div
        ref={(node) => {
          scrollContainerRef.current = node;
          stageWrapperRef.current = node;
        }}
        data-testid="fullscreen-preview-scroll-stage"
        tabIndex={0}
        aria-label="Full-screen celebration website preview"
        className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y focus:outline-none ${
          activeDevice === 'desktop' && !needsVirtualScale
            ? 'bg-white'
            : 'bg-[#181214] p-2 sm:p-6'
        }`}
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {needsVirtualScale ? (
          <div
            data-testid="fullscreen-preview-scaled-wrapper"
            className="mx-auto relative overflow-hidden"
            style={{
              width: `${Math.round(targetVirtualWidth * virtualScale)}px`,
              height:
                scaledContentHeight > 0 ? `${scaledContentHeight}px` : 'auto',
            }}
          >
            <div
              ref={scaledFrameRef}
              data-testid="fullscreen-preview-device-frame"
              style={{
                width: `${targetVirtualWidth}px`,
                transform: `scale(${virtualScale})`,
                transformOrigin: 'top left',
              }}
              className={`bg-white transition-all duration-200 ${
                activeDevice === 'tablet'
                  ? 'rounded-[24px] border-[6px] border-[#2B2123] shadow-2xl overflow-hidden'
                  : 'rounded-xl border border-white/15 shadow-2xl overflow-hidden'
              }`}
            >
              <DemoWeddingView
                demoData={previewData}
                isStudioPreview={true}
                studioViewport={activeDevice}
                studioScrollContainerRef={scrollContainerRef}
                studioCommand={studioCommand}
                onOpenCreateStudio={() => undefined}
              />
            </div>
          </div>
        ) : (
          <div
            data-testid="fullscreen-preview-device-frame"
            className={`bg-white transition-all duration-200 ${
              activeDevice === 'mobile'
                ? stageWidth < 430
                  ? 'w-full max-w-[430px] mx-auto rounded-2xl border border-white/15 shadow-2xl overflow-hidden'
                  : 'w-full max-w-[390px] mx-auto rounded-[34px] border-[7px] border-[#2B2123] shadow-2xl overflow-hidden'
                : activeDevice === 'tablet'
                ? 'w-full max-w-[768px] mx-auto rounded-[24px] border-[6px] border-[#2B2123] shadow-2xl overflow-hidden'
                : 'w-full min-h-full'
            }`}
          >
            <DemoWeddingView
              demoData={previewData}
              isStudioPreview={true}
              studioViewport={activeDevice}
              studioScrollContainerRef={scrollContainerRef}
              studioCommand={studioCommand}
              onOpenCreateStudio={() => undefined}
            />
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
};
