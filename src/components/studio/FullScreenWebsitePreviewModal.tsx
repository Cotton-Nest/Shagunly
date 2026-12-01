import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import type { DemoWeddingData } from '../../data/shagunlyData';
import {
  DemoWeddingView,
  type DemoWeddingStudioCommand,
} from '../DemoWeddingView';
import type { StudioPreviewDevice } from './StudioLivePreviewPane';

interface FullScreenWebsitePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewData: DemoWeddingData;
  device?: StudioPreviewDevice;
  onChangeDevice?: (device: StudioPreviewDevice) => void;
  studioCommand?: DemoWeddingStudioCommand | null;
  previewModeLabel?: string;
}

export const FullScreenWebsitePreviewModal: React.FC<
  FullScreenWebsitePreviewModalProps
> = ({
  isOpen,
  onClose,
  previewData,
  device: controlledDevice,
  onChangeDevice,
  studioCommand = null,
  previewModeLabel,
}) => {
  const [internalDevice, setInternalDevice] = useState<StudioPreviewDevice>(
    controlledDevice || 'desktop'
  );
  const [internalCommand, setInternalCommand] =
    useState<DemoWeddingStudioCommand | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pushedPreviewHistoryRef = useRef(false);
  const pushedInnerSectionHistoryRef = useRef(false);
  const closingViaBackRef = useRef(false);
  const hasInnerOverlayRef = useRef(false);
  const openerElementRef = useRef<HTMLElement | null>(null);
  const internalCmdSeqRef = useRef(10000);

  const activeDevice = controlledDevice || internalDevice;
  const effectiveCommand = internalCommand || studioCommand;

  useEffect(() => {
    if (controlledDevice) {
      setInternalDevice(controlledDevice);
    }
  }, [controlledDevice]);

  useEffect(() => {
    if (studioCommand) {
      setInternalCommand(studioCommand);
    }
  }, [studioCommand]);

  const handleSelectDevice = (nextDevice: StudioPreviewDevice) => {
    setInternalDevice(nextDevice);
    if (onChangeDevice) {
      onChangeDevice(nextDevice);
    }
  };

  const exitBrowserFullscreenIfActive = useCallback(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      try {
        void document.exitFullscreen?.();
      } catch {
        // Ignore fullscreen API errors in sandboxed frames
      }
    }
  }, []);

  const restoreOpenerFocus = useCallback(() => {
    const el = openerElementRef.current;
    openerElementRef.current = null;
    if (el && typeof el.focus === 'function') {
      requestAnimationFrame(() => {
        try {
          el.focus({ preventScroll: true });
        } catch {
          el.focus();
        }
      });
    }
  }, []);

  const handleExitPreview = useCallback(() => {
    exitBrowserFullscreenIfActive();
    onClose();
    restoreOpenerFocus();
  }, [exitBrowserFullscreenIfActive, onClose, restoreOpenerFocus]);

  const handleInnerOverlayOpenChange = useCallback((innerOpen: boolean) => {
    const wasOpen = hasInnerOverlayRef.current;
    hasInnerOverlayRef.current = innerOpen;

    if (typeof window === 'undefined' || !window.history?.pushState) return;

    if (innerOpen && !wasOpen && !pushedInnerSectionHistoryRef.current) {
      try {
        window.history.pushState(
          {
            ...(window.history.state || {}),
            shagunShriFullScreenPreview: true,
            shagunShriPreviewInnerSection: true,
          },
          ''
        );
        pushedInnerSectionHistoryRef.current = true;
      } catch {
        pushedInnerSectionHistoryRef.current = false;
      }
    } else if (!innerOpen && wasOpen && pushedInnerSectionHistoryRef.current) {
      pushedInnerSectionHistoryRef.current = false;
      if (window.history.state?.shagunShriPreviewInnerSection) {
        try {
          window.history.back();
        } catch {
          // Ignore sandbox history back errors
        }
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      openerElementRef.current = document.activeElement;
    }

    // Push a transient browser history entry so Browser Back / Android Back exits full-screen preview cleanly
    if (typeof window !== 'undefined' && window.history?.pushState) {
      try {
        window.history.pushState(
          { ...(window.history.state || {}), shagunShriFullScreenPreview: true },
          ''
        );
        pushedPreviewHistoryRef.current = true;
      } catch {
        pushedPreviewHistoryRef.current = false;
      }
    }

    const handlePopState = () => {
      // If an inner section/wish modal was open inside the preview, close that section first
      if (hasInnerOverlayRef.current || pushedInnerSectionHistoryRef.current) {
        pushedInnerSectionHistoryRef.current = false;
        hasInnerOverlayRef.current = false;
        internalCmdSeqRef.current += 1;
        setInternalCommand({
          seq: internalCmdSeqRef.current,
          type: 'close_section',
        });
        return;
      }

      if (pushedPreviewHistoryRef.current) {
        pushedPreviewHistoryRef.current = false;
        closingViaBackRef.current = true;
        exitBrowserFullscreenIfActive();
        onClose();
        restoreOpenerFocus();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // When an individual website section or wish modal is open inside the preview,
        // DemoWeddingView's capture-phase Escape listener closes that section first and calls stopPropagation.
        if (hasInnerOverlayRef.current) {
          hasInnerOverlayRef.current = false;
          internalCmdSeqRef.current += 1;
          setInternalCommand({
            seq: internalCmdSeqRef.current,
            type: 'close_section',
          });
          event.stopPropagation();
          return;
        }
        event.stopPropagation();
        handleExitPreview();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);

      if (
        pushedInnerSectionHistoryRef.current &&
        typeof window !== 'undefined' &&
        window.history?.state?.shagunShriPreviewInnerSection
      ) {
        pushedInnerSectionHistoryRef.current = false;
        try {
          window.history.back();
        } catch {
          // Ignore sandbox history errors
        }
      }

      if (
        pushedPreviewHistoryRef.current &&
        !closingViaBackRef.current &&
        typeof window !== 'undefined' &&
        window.history?.state?.shagunShriFullScreenPreview
      ) {
        pushedPreviewHistoryRef.current = false;
        try {
          window.history.back();
        } catch {
          // Ignore history back errors in restricted sandbox environments
        }
      }
      closingViaBackRef.current = false;
    };
  }, [isOpen, onClose, exitBrowserFullscreenIfActive, restoreOpenerFocus, handleExitPreview]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-[#161210] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Celebration Website Preview"
      data-testid="full-screen-website-preview"
    >
      {/* ================================================================= */}
      {/* PERMANENT FIXED TOP PREVIEW TOOLBAR (Outside website renderer)     */}
      {/* ================================================================= */}
      <header
        aria-label="Preview Controls"
        data-testid="full-screen-preview-toolbar"
        className="w-full h-13 px-3 sm:px-5 bg-[#1B1513] border-b border-white/15 text-white flex items-center justify-between gap-2 shrink-0 z-[10000] shadow-md select-none"
      >
        {/* Left: Back to Editor button with left arrow */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleExitPreview}
            data-testid="preview-back-to-editor-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#782F40] hover:bg-[#8E384C] px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-white transition whitespace-nowrap cursor-pointer shadow-xs shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Back to Editor</span>
          </button>

          {previewModeLabel && (
            <span className="hidden lg:inline-flex items-center rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 truncate">
              {previewModeLabel}
            </span>
          )}
        </div>

        {/* Center: Mobile, Tablet, Desktop preview icons */}
        <div
          className="flex items-center rounded-lg border border-white/15 bg-black/35 p-0.5 shrink-0"
          role="group"
          aria-label="Viewport Mode"
        >
          <button
            type="button"
            onClick={() => handleSelectDevice('mobile')}
            aria-pressed={activeDevice === 'mobile'}
            aria-label="Mobile View"
            title="Mobile View (390px)"
            data-testid="preview-device-mobile-btn"
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
              activeDevice === 'mobile'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Mobile View</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectDevice('tablet')}
            aria-pressed={activeDevice === 'tablet'}
            aria-label="Tablet View"
            title="Tablet View (768px)"
            data-testid="preview-device-tablet-btn"
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
              activeDevice === 'tablet'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Tablet className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Tablet View</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectDevice('desktop')}
            aria-pressed={activeDevice === 'desktop'}
            aria-label="Desktop View"
            title="Desktop View"
            data-testid="preview-device-desktop-btn"
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
              activeDevice === 'desktop'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Monitor className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Desktop View</span>
          </button>
        </div>

        {/* Extreme Right: Close Preview (X) button */}
        <div className="flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={handleExitPreview}
            aria-label="Close Preview"
            title="Close Preview (Esc)"
            data-testid="preview-close-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white transition whitespace-nowrap cursor-pointer"
          >
            <span className="hidden sm:inline">Close Preview</span>
            <span className="sr-only">Exit Full Screen</span>
            <X className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </header>

      {/* Main Full-Viewport Website Renderer Stage (scrolls independently below permanent top toolbar) */}
      <div
        ref={scrollContainerRef}
        data-testid="full-screen-preview-scroll-stage"
        className={`flex-1 w-full min-h-0 overflow-y-auto ${
          activeDevice === 'desktop'
            ? 'bg-[#FAF7F2]'
            : 'bg-[#1F1917] flex justify-center items-start py-6 px-3 sm:px-6'
        }`}
      >
        <div
          className={
            activeDevice === 'mobile'
              ? 'w-full max-w-[390px] min-h-[820px] rounded-[34px] border-[7px] border-stone-800 bg-white shadow-2xl overflow-hidden transition-all duration-200'
              : activeDevice === 'tablet'
              ? 'w-full max-w-[768px] min-h-[920px] rounded-[24px] border-[5px] border-stone-800 bg-white shadow-2xl overflow-hidden transition-all duration-200'
              : 'w-full min-h-full bg-white'
          }
        >
          <DemoWeddingView
            demoData={previewData}
            onOpenCreateStudio={handleExitPreview}
            isStudioPreview={true}
            studioViewport={activeDevice}
            hideStudioStatusStrip={true}
            studioCommand={effectiveCommand}
            studioScrollContainerRef={scrollContainerRef}
            onOverlayOpenChange={handleInnerOverlayOpenChange}
          />
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
};
