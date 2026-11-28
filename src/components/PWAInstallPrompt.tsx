import React, { useState } from 'react';
import { Download, X, Share, PlusSquare } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { BRAND_CONFIG } from '../config/brandConfig';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => install()}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs font-medium text-[#262626] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-[#782F40]" />
        <span>Install {BRAND_CONFIG.brandName} App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs font-medium text-[#262626] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#782F40]" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 shadow-xl text-[#262626]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif-luxury text-xl font-semibold text-[#262626]">
                  Install {BRAND_CONFIG.brandName} on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-[#262626]/60 hover:text-[#262626] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs text-[#262626]/80 leading-relaxed">
                <p className="flex items-center gap-2">
                  <Share className="w-4 h-4 text-[#782F40] shrink-0" />
                  <span>1. Tap the <strong>Share</strong> button in your Safari toolbar.</span>
                </p>
                <p className="flex items-center gap-2">
                  <PlusSquare className="w-4 h-4 text-[#782F40] shrink-0" />
                  <span>2. Scroll down and select <strong>Add to Home Screen</strong>.</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#782F40] hover:bg-[#5E2331] py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#782F40] px-3.5 py-2 text-xs font-medium text-[#FAF7F2] shadow-lg border border-[#B89A5E]/40">
      <span>Offline Mode — Viewing cached {BRAND_CONFIG.brandName} experience.</span>
    </div>
  );
};
