import { useState, useEffect, useCallback } from 'react';

export type StudioPreviewDevice = 'desktop' | 'tablet' | 'mobile';

/**
 * Determines the appropriate default website preview device view based on
 * actual browser viewport dimensions, orientation, and touch capability.
 *
 * Responsive breakpoints:
 * - Below 768px: Mobile ('mobile')
 * - 768px to 1023px: Tablet ('tablet')
 * - 1024px and above: Desktop ('desktop'), accounting for tablet landscape
 *   orientation (e.g., 1024–1180px width with <=860px height) and touch-capable
 *   tablet devices (<1280px width with coarse pointer / multi-touch).
 */
export function detectDefaultStudioPreviewDevice(
  explicitWidth?: number,
  explicitHeight?: number
): StudioPreviewDevice {
  if (typeof window === 'undefined') {
    return 'desktop';
  }

  const width =
    typeof explicitWidth === 'number' && explicitWidth > 0
      ? explicitWidth
      : window.innerWidth || document.documentElement?.clientWidth || 1280;
  const height =
    typeof explicitHeight === 'number' && explicitHeight > 0
      ? explicitHeight
      : window.innerHeight || document.documentElement?.clientHeight || 800;

  if (width < 768) {
    return 'mobile';
  }

  if (width < 1024) {
    return 'tablet';
  }

  // Account for tablet landscape orientation (e.g. 1024x768, 1180x820 iPad landscape)
  // and touch-capable devices under 1280px width.
  if (width < 1280) {
    const isCoarsePointer =
      typeof window.matchMedia === 'function' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        window.matchMedia('(hover: none)').matches);
    const hasMultiTouch =
      typeof navigator !== 'undefined' &&
      typeof navigator.maxTouchPoints === 'number' &&
      navigator.maxTouchPoints > 1;
    const isTabletLandscapeProportion = width <= 1180 && height <= 860 && width > height;

    if (isCoarsePointer || hasMultiTouch || isTabletLandscapeProportion) {
      return 'tablet';
    }
  }

  return 'desktop';
}

export interface AutomaticPreviewDeviceController {
  previewDevice: StudioPreviewDevice;
  isAutoDeviceMode: boolean;
  detectedDevice: StudioPreviewDevice;
  setPreviewDevice: (device: StudioPreviewDevice) => void;
  resetToAutoDeviceView: () => void;
}

/**
 * Manages automatic device view detection with manual override persistence
 * and "Reset to Device View" restoration across the website editing session.
 */
export function useAutomaticPreviewDevice(
  initialAutoMode = true
): AutomaticPreviewDeviceController {
  const [isAutoDeviceMode, setIsAutoDeviceMode] = useState<boolean>(initialAutoMode);
  const [detectedDevice, setDetectedDevice] = useState<StudioPreviewDevice>(() =>
    detectDefaultStudioPreviewDevice()
  );
  const [previewDevice, setPreviewDeviceState] = useState<StudioPreviewDevice>(() =>
    detectDefaultStudioPreviewDevice()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleViewportChange = () => {
      const nextDetected = detectDefaultStudioPreviewDevice(
        window.innerWidth,
        window.innerHeight
      );
      setDetectedDevice(nextDetected);
      if (isAutoDeviceMode) {
        setPreviewDeviceState(nextDetected);
      }
    };

    handleViewportChange();
    window.addEventListener('resize', handleViewportChange, { passive: true });
    window.addEventListener('orientationchange', handleViewportChange, { passive: true });

    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('orientationchange', handleViewportChange);
    };
  }, [isAutoDeviceMode]);

  const setPreviewDevice = useCallback((nextDevice: StudioPreviewDevice) => {
    setIsAutoDeviceMode(false);
    setPreviewDeviceState(nextDevice);
  }, []);

  const resetToAutoDeviceView = useCallback(() => {
    const nextDetected = detectDefaultStudioPreviewDevice();
    setDetectedDevice(nextDetected);
    setIsAutoDeviceMode(true);
    setPreviewDeviceState(nextDetected);
  }, []);

  return {
    previewDevice,
    isAutoDeviceMode,
    detectedDevice,
    setPreviewDevice,
    resetToAutoDeviceView,
  };
}
