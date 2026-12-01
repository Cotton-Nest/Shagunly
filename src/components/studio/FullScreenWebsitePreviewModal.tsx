import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  Minimize2,
  Monitor,
  Smartphone,
  Tablet,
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
}) => {
  const [internalDevice, setInternalDevice] = useState<StudioPreviewDevice>(
    controlledDevice || 'desktop'
  );
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pushedHistoryRef = useRef(false);
  const closingViaBackRef = useRef(false);

  const activeDevice = controlledDevice || internalDevice;

  const handleSelectDevice = (nextDevice: StudioPreviewDevice) => {
    setInternalDevice(nextDevice);
    if (onChangeDevice) {
      onChangeDevice(nextDevice);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    // Push a transient browser history entry so Browser Back exits full-screen preview cleanly
    if (typeof window !== 'undefined' && window.history?.pushState) {
      try {
        window.history.pushState(
          { ...(window.history.state || {}), shagunShriFullScreenPreview: true },
          ''
        );
        pushedHistoryRef.current = true;
      } catch {
        pushedHistoryRef.current = false;
      }
    }

    const handlePopState = () => {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        closingViaBackRef.current = true;
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
      if (
        pushedHistoryRef.current &&
        !closingViaBackRef.current &&
        typeof window !== 'undefined' &&
        window.history?.state?.shagunShriFullScreenPreview
      ) {
        pushedHistoryRef.current = false;
        try {
          window.history.back();
        } catch {
          // Ignore history back errors in restricted sandbox environments
        }
      }
      closingViaBackRef.current = false;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex flex-col bg-[#161210] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Celebration Website Preview"
      data-testid="full-screen-website-preview"
    >
      {/* Visually separated, collapsible floating preview toolbar */}
      <aside
        aria-label="Preview Controls"
        data-testid="full-screen-preview-toolbar"
        className="fixed bottom-4 right-4 z-[95] flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#1B1513]/95 px-2.5 py-2 text-white shadow-2xl backdrop-blur-md transition-all duration-200"
      >
        {isToolbarCollapsed ? (
          <>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Editor
            </button>
            <button
              type="button"
              onClick={() => setIsToolbarCollapsed(false)}
              title="Expand Preview Toolbar"
              aria-label="Expand Preview Toolbar"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-white/15 transition cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#782F40] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8E384C] transition whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Editor
            </button>

            <div
              className="flex items-center rounded-xl border border-white/10 bg-black/30 p-0.5"
              role="group"
              aria-label="Viewport Mode"
            >
              <button
                type="button"
                onClick={() => handleSelectDevice('mobile')}
                aria-pressed={activeDevice === 'mobile'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  activeDevice === 'mobile'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile View
              </button>
              <button
                type="button"
                onClick={() => handleSelectDevice('tablet')}
                aria-pressed={activeDevice === 'tablet'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  activeDevice === 'tablet'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Tablet className="h-3.5 w-3.5" />
                Tablet View
              </button>
              <button
                type="button"
                onClick={() => handleSelectDevice('desktop')}
                aria-pressed={activeDevice === 'desktop'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  activeDevice === 'desktop'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop View
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-stone-100 hover:bg-white/20 transition whitespace-nowrap cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Exit Full Screen
            </button>

            <button
              type="button"
              onClick={() => setIsToolbarCollapsed(true)}
              title="Collapse Preview Toolbar"
              aria-label="Collapse Preview Toolbar"
              className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-1.5 text-stone-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </aside>

      {/* Main Full-Viewport Website Renderer Stage */}
      <div
        ref={scrollContainerRef}
        className={`flex-1 w-full h-full overflow-y-auto ${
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
            onOpenCreateStudio={onClose}
            isStudioPreview={true}
            studioViewport={activeDevice}
            hideStudioStatusStrip={true}
            studioCommand={studioCommand}
            studioScrollContainerRef={scrollContainerRef}
          />
        </div>
      </div>
    </div>
  );
};
