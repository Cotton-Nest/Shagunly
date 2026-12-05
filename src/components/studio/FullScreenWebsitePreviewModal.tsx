import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Eye,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import type { DemoWeddingData } from '../../data/shagunlyData';
import { DemoWeddingView, type DemoWeddingStudioCommand } from '../DemoWeddingView';
import type { StudioPreviewDevice } from './StudioLivePreviewPane';

export interface FullScreenWebsitePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewData: DemoWeddingData;
  device?: StudioPreviewDevice;
  onChangeDevice?: (device: StudioPreviewDevice) => void;
  studioCommand?: DemoWeddingStudioCommand | null;
  previewModeLabel?: string;
}

/**
 * Full-Screen Website Preview Overlay.
 *
 * Displays the celebration website across the full browser viewport without
 * editor sidebars, forms, or configuration panels. Provides Desktop, Tablet,
 * and Mobile viewport switching with true virtual-viewport scaling on smaller
 * screens, plus "Back to Editor" and "Close Preview" actions.
 */
export const FullScreenWebsitePreviewModal: React.FC<FullScreenWebsitePreviewModalProps> = ({
  isOpen,
  onClose,
  previewData,
  device: controlledDevice,
  onChangeDevice,
  studioCommand = null,
  previewModeLabel = 'Private Draft Preview',
}) => {
  const [internalDevice, setInternalDevice] = useState<StudioPreviewDevice>(
    controlledDevice || 'desktop'
  );
  const [hasInnerWebsiteOverlayOpen, setHasInnerWebsiteOverlayOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const contentMeasureRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [scaledContentHeight, setScaledContentHeight] = useState<number>(0);

  const activeDevice = controlledDevice || internalDevice;

  const handleDeviceChange = (next: StudioPreviewDevice) => {
    setInternalDevice(next);
    onChangeDevice?.(next);
  };

  useEffect(() => {
    if (controlledDevice) {
      setInternalDevice(controlledDevice);
    }
  }, [controlledDevice]);

  // Measure available stage width so Desktop (1280px) or Tablet (768px) preview modes
  // render at their true canonical viewport width and scale proportionally on smaller screens.
  useEffect(() => {
    if (!isOpen) return;
    const updateWidth = () => {
      const el = stageWrapperRef.current;
      if (el && el.clientWidth > 0) {
        setStageWidth(el.clientWidth);
      } else if (typeof window !== 'undefined') {
        setStageWidth(window.innerWidth);
      }
    };
    updateWidth();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateWidth())
        : null;
    if (ro && stageWrapperRef.current) {
      ro.observe(stageWrapperRef.current);
    }
    window.addEventListener('resize', updateWidth);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isOpen, activeDevice]);

  const targetCanonicalWidth =
    activeDevice === 'mobile' ? 390 : activeDevice === 'tablet' ? 768 : 1280;
  const horizontalStagePadding = activeDevice === 'desktop' ? 0 : 16;
  const usableWidth = Math.max(280, stageWidth - horizontalStagePadding);
  const needsVirtualScale = usableWidth < targetCanonicalWidth;
  const virtualScale = needsVirtualScale
    ? Math.max(0.22, Number((usableWidth / targetCanonicalWidth).toFixed(4)))
    : 1;

  useEffect(() => {
    if (!isOpen || !needsVirtualScale) {
      setScaledContentHeight(0);
      return;
    }
    const el = contentMeasureRef.current;
    if (!el) return;
    const measure = () => {
      if (contentMeasureRef.current) {
        setScaledContentHeight(
          Math.ceil(contentMeasureRef.current.scrollHeight * virtualScale)
        );
      }
    };
    measure();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measure())
        : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [isOpen, needsVirtualScale, virtualScale, activeDevice, previewData]);

  // Lock background document scroll while full-screen preview is open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Escape key closes the full-screen preview ONLY when no inner website overlay is open
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (hasInnerWebsiteOverlayOpen) {
        return;
      }
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasInnerWebsiteOverlayOpen, onClose]);

  if (!isOpen) return null;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full-screen website preview for ${previewData.coupleNames}`}
      data-testid="fullscreen-website-preview-modal"
      data-preview-device={activeDevice}
      className="fixed inset-0 z-50 bg-[#140F10] flex flex-col overflow-hidden"
    >
      {/* Top Preview Control Bar */}
      <header className="min-h-13 px-2 sm:px-5 py-1.5 bg-[#1C1417] border-b border-white/15 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 text-[#FAF7F2]">
        {/* Left: Back to Editor button + Celebration Name */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onClose}
            data-testid="fullscreen-preview-back-to-editor"
            className="min-h-[34px] px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-[#FAF7F2] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#E4D5C3]" />
            <span className="hidden sm:inline">Back to Editor</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div className="hidden md:flex items-center gap-2 min-w-0">
            <span className="text-white/30">|</span>
            <span className="font-serif-luxury text-base font-bold text-[#FAF7F2] truncate max-w-[180px] lg:max-w-[320px]">
              {previewData.coupleNames}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#782F40]/80 border border-[#B89A5E]/40 text-[11px] font-semibold text-[#E4D5C3] whitespace-nowrap">
              <Eye className="w-3 h-3" />
              <span>{previewModeLabel}</span>
            </span>
          </div>
        </div>

        {/* Center: Viewport Switcher (Desktop / Tablet / Mobile) */}
        <div
          role="group"
          aria-label="Preview viewport mode"
          className="inline-flex items-center rounded-xl bg-black/40 border border-white/15 p-0.5 shrink-0"
        >
          {(
            [
              {
                id: 'desktop' as const,
                label: 'Desktop View',
                shortLabel: 'Desktop',
                icon: Monitor,
              },
              {
                id: 'tablet' as const,
                label: 'Tablet View',
                shortLabel: 'Tablet',
                icon: Tablet,
              },
              {
                id: 'mobile' as const,
                label: 'Mobile View',
                shortLabel: 'Mobile',
                icon: Smartphone,
              },
            ]
          ).map((vp) => {
            const Icon = vp.icon;
            const active = activeDevice === vp.id;
            return (
              <button
                key={vp.id}
                type="button"
                data-testid={`fullscreen-preview-viewport-${vp.id}`}
                onClick={() => handleDeviceChange(vp.id)}
                className={`min-h-[30px] px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#782F40] text-white shadow-xs'
                    : 'text-[#FAF7F2]/75 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">{vp.label}</span>
                <span className="hidden min-[360px]:inline lg:hidden">{vp.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Close Preview */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            data-testid="fullscreen-preview-close-btn"
            aria-label="Close Preview"
            className="min-h-[34px] px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] border border-[#B89A5E]/40 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5 text-[#E4D5C3]" />
            <span className="hidden sm:inline">Close Preview</span>
          </button>
        </div>
      </header>

      {/* Main Full-Screen Preview Stage */}
      <div
        ref={(node) => {
          scrollContainerRef.current = node;
          stageWrapperRef.current = node;
        }}
        data-testid="fullscreen-preview-scroll-stage"
        className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden ${
          activeDevice === 'desktop'
            ? 'bg-white'
            : 'bg-[#181214] p-2 sm:p-6 flex flex-col items-center'
        }`}
      >
        {needsVirtualScale ? (
          <div
            className="w-full flex justify-center overflow-hidden"
            style={{
              height: scaledContentHeight > 0 ? `${scaledContentHeight}px` : 'auto',
            }}
          >
            <div
              ref={contentMeasureRef}
              data-testid="fullscreen-preview-device-frame"
              data-virtual-scaled="true"
              data-canonical-width={targetCanonicalWidth}
              className={`bg-white transition-all duration-200 shrink-0 ${
                activeDevice === 'mobile'
                  ? 'rounded-[32px] border-[6px] border-[#2B2123] shadow-2xl overflow-hidden'
                  : activeDevice === 'tablet'
                  ? 'rounded-[24px] border-[6px] border-[#2B2123] shadow-2xl overflow-hidden'
                  : 'w-full min-h-full'
              }`}
              style={{
                width: `${targetCanonicalWidth}px`,
                transform: `scale(${virtualScale})`,
                transformOrigin: 'top center',
              }}
            >
              <DemoWeddingView
                demoData={previewData}
                isStudioPreview={true}
                hideStudioStatusStrip={true}
                studioViewport={activeDevice}
                studioCommand={studioCommand}
                studioScrollContainerRef={scrollContainerRef}
                onOverlayOpenChange={setHasInnerWebsiteOverlayOpen}
                onOpenCreateStudio={onClose}
              />
            </div>
          </div>
        ) : (
          <div
            data-testid="fullscreen-preview-device-frame"
            data-virtual-scaled="false"
            data-canonical-width={targetCanonicalWidth}
            className={`bg-white transition-all duration-200 ${
              activeDevice === 'mobile'
                ? 'w-full max-w-[390px] rounded-[34px] border-[7px] border-[#2B2123] shadow-2xl overflow-hidden my-auto'
                : activeDevice === 'tablet'
                ? 'w-full max-w-[768px] rounded-[24px] border-[6px] border-[#2B2123] shadow-2xl overflow-hidden my-auto'
                : 'w-full min-h-full'
            }`}
          >
            <DemoWeddingView
              demoData={previewData}
              isStudioPreview={true}
              hideStudioStatusStrip={true}
              studioViewport={activeDevice}
              studioCommand={studioCommand}
              studioScrollContainerRef={scrollContainerRef}
              onOverlayOpenChange={setHasInnerWebsiteOverlayOpen}
              onOpenCreateStudio={onClose}
            />
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
};
