import React, { useEffect, useRef, useState } from 'react';

export interface LiquidAmbientCanvasProps {
  primaryColor?: string;
  accentColor?: string;
  secondaryColor?: string;
  intensity?: 'subtle' | 'editorial' | 'vibrant';
  darkSurface?: boolean;
  className?: string;
}

/**
 * Pure GPU-composited organic liquid silk & gold foil backdrop layer.
 * Uses only transform, border-radius, and opacity with pointer-events: none.
 */
export const LiquidAmbientCanvas: React.FC<LiquidAmbientCanvasProps> = ({
  primaryColor = '#782F40',
  accentColor = '#B89A5E',
  secondaryColor = '#E4D5C3',
  intensity = 'editorial',
  darkSurface = false,
  className = '',
}) => {
  const opacityScale =
    intensity === 'vibrant' ? (darkSurface ? 0.28 : 0.2) : intensity === 'subtle' ? 0.1 : darkSurface ? 0.2 : 0.14;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Top-right organic morphing liquid silk pool */}
      <div
        className="shagun-liquid-blob-a absolute -top-24 -right-20 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] blur-3xl"
        style={{
          background: `radial-gradient(circle at 35% 35%, ${accentColor}, ${primaryColor} 72%, transparent 100%)`,
          opacity: opacityScale,
        }}
      />

      {/* Bottom-left organic morphing champagne-gold liquid mist */}
      <div
        className="shagun-liquid-blob-b absolute -bottom-28 -left-24 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] blur-3xl"
        style={{
          background: `radial-gradient(circle at 60% 45%, ${secondaryColor}, ${accentColor} 68%, transparent 100%)`,
          opacity: opacityScale * 0.92,
        }}
      />

      {/* Center subtle breathing lotus-gold radial halo */}
      <div
        className="shagun-anim-liquid-aura absolute top-1/3 left-1/2 -translate-x-1/2 w-[540px] h-[260px] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(ellipse at center, ${accentColor}30 0%, transparent 72%)`,
          opacity: darkSurface ? 0.45 : 0.65,
        }}
      />
    </div>
  );
};

export interface LiquidRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Progressive below-the-fold scroll entrance that guarantees visibility if
 * IntersectionObserver is unsupported, reduced-motion is preferred, or the
 * element begins in or near the viewport.
 */
export const LiquidReveal: React.FC<LiquidRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return true;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (revealed) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 1.08) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '80px 0px' }
    );

    observer.observe(node);
    const safetyTimer = window.setTimeout(() => setRevealed(true), 1200);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
    };
  }, [revealed]);

  return (
    <div
      ref={ref}
      className={`${
        revealed ? 'shagun-anim-liquid-silk' : 'opacity-0 translate-y-4'
      } transition-[opacity,transform] duration-700 ${className}`}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
};
