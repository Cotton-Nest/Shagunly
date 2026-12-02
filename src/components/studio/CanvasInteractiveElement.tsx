import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Lock, Move, RotateCcw } from 'lucide-react';
import {
  type CreativeElementLayoutConfig,
  type CreativeSelectionDescriptor,
  type CreativeStudioDesignConfig,
  resolveCreativeElementLayoutProps,
} from '../../utils/creativeStudioEngine';

export type ResizeHandleDirection =
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w';

export interface CanvasGuideState {
  verticalCenter?: boolean;
  horizontalCenter?: boolean;
  snapHint?: string | null;
}

export interface CanvasInteractionContextValue {
  isCreativeCanvas: boolean;
  selectedElementId: string | null;
  viewport: 'desktop' | 'tablet' | 'mobile';
  zoomPct: number;
  gridSnapEnabled: boolean;
  creativeConfig?: CreativeStudioDesignConfig | null;
  stageContainerRef?: React.RefObject<HTMLDivElement | null>;
  onSelectElement?: (selection: CreativeSelectionDescriptor) => void;
  onCommitElementLayout?: (
    elementId: string,
    patch: Partial<CreativeElementLayoutConfig> | null
  ) => void;
  onGuidesChange?: (guides: CanvasGuideState) => void;
}

const DEFAULT_CANVAS_CONTEXT: CanvasInteractionContextValue = {
  isCreativeCanvas: false,
  selectedElementId: null,
  viewport: 'desktop',
  zoomPct: 100,
  gridSnapEnabled: true,
};

const CanvasInteractionContext = createContext<CanvasInteractionContextValue>(
  DEFAULT_CANVAS_CONTEXT
);

export const CanvasInteractionProvider: React.FC<
  CanvasInteractionContextValue & { children: React.ReactNode }
> = ({ children, ...value }) => {
  return (
    <CanvasInteractionContext.Provider value={value}>
      {children}
    </CanvasInteractionContext.Provider>
  );
};

export function useCanvasInteraction(): CanvasInteractionContextValue {
  return useContext(CanvasInteractionContext);
}

export interface CanvasInteractiveElementProps {
  elementId: string;
  selection: CreativeSelectionDescriptor;
  creativeConfigOverride?: CreativeStudioDesignConfig | null;
  viewportOverride?: 'desktop' | 'tablet' | 'mobile';
  locked?: boolean;
  enableMove?: boolean;
  enableResize?: boolean;
  inlineBlock?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

const RESIZE_HANDLE_META: Array<{
  dir: ResizeHandleDirection;
  className: string;
  cursor: string;
  label: string;
}> = [
  { dir: 'nw', className: '-top-1.5 -left-1.5', cursor: 'nwse-resize', label: 'Resize top-left' },
  { dir: 'n', className: '-top-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize', label: 'Resize top' },
  { dir: 'ne', className: '-top-1.5 -right-1.5', cursor: 'nesw-resize', label: 'Resize top-right' },
  { dir: 'e', className: 'top-1/2 -right-1.5 -translate-y-1/2', cursor: 'ew-resize', label: 'Resize right' },
  { dir: 'se', className: '-bottom-1.5 -right-1.5', cursor: 'nwse-resize', label: 'Resize bottom-right' },
  { dir: 's', className: '-bottom-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize', label: 'Resize bottom' },
  { dir: 'sw', className: '-bottom-1.5 -left-1.5', cursor: 'nesw-resize', label: 'Resize bottom-left' },
  { dir: 'w', className: 'top-1/2 -left-1.5 -translate-y-1/2', cursor: 'ew-resize', label: 'Resize left' },
];

export const CanvasInteractiveElement: React.FC<CanvasInteractiveElementProps> = ({
  elementId,
  selection,
  creativeConfigOverride,
  viewportOverride,
  locked: lockedProp = false,
  enableMove = true,
  enableResize = true,
  inlineBlock = false,
  className = '',
  style,
  children,
}) => {
  const ctx = useCanvasInteraction();
  const effectiveConfig =
    creativeConfigOverride !== undefined ? creativeConfigOverride : ctx.creativeConfig;
  const effectiveViewport = viewportOverride || ctx.viewport;
  const isLayerLocked =
    lockedProp || Boolean(effectiveConfig?.layerMeta?.[elementId]?.locked);

  const resolved = resolveCreativeElementLayoutProps(
    effectiveConfig,
    elementId,
    effectiveViewport
  );

  const [transientMove, setTransientMove] = useState<{
    xPct: number;
    offsetY: number;
  } | null>(null);
  const [transientSize, setTransientSize] = useState<{
    widthPct?: number;
    heightPx?: number;
  } | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
    };
  }, []);

  const isSelected =
    ctx.isCreativeCanvas &&
    (ctx.selectedElementId === elementId ||
      (selection.blockId && ctx.selectedElementId === selection.blockId));

  // Merge transient drag/resize state with persisted layout styles
  const effectiveXPct =
    transientMove !== null
      ? transientMove.xPct
      : typeof resolved.layout.xPct === 'number'
      ? resolved.layout.xPct
      : 0;
  const effectiveOffsetY =
    transientMove !== null
      ? transientMove.offsetY
      : typeof resolved.layout.offsetY === 'number'
      ? resolved.layout.offsetY
      : 0;
  const effectiveWidthPct =
    transientSize?.widthPct !== undefined
      ? transientSize.widthPct
      : resolved.layout.widthPct;
  const effectiveHeightPx =
    transientSize?.heightPx !== undefined
      ? transientSize.heightPx
      : resolved.layout.heightPx;

  const computedStyle: React.CSSProperties = {
    ...resolved.wrapperStyle,
    ...(style || {}),
  };

  if (transientMove !== null) {
    const safeXPct =
      effectiveViewport === 'mobile'
        ? Math.max(-18, Math.min(18, effectiveXPct))
        : Math.max(-45, Math.min(45, effectiveXPct));
    const safeY = Math.max(-320, Math.min(320, effectiveOffsetY));
    computedStyle.transform = `translate3d(${safeXPct}%, ${safeY}px, 0)`;
    computedStyle.position = 'relative';
  }
  if (typeof effectiveWidthPct === 'number' && effectiveWidthPct > 0) {
    const safeW =
      effectiveViewport === 'mobile'
        ? Math.max(45, Math.min(100, effectiveWidthPct))
        : Math.max(20, Math.min(100, effectiveWidthPct));
    computedStyle.width = `${safeW}%`;
    computedStyle.marginLeft = resolved.layout.anchor === 'left' ? '0px' : 'auto';
    computedStyle.marginRight = resolved.layout.anchor === 'right' ? '0px' : 'auto';
  }
  if (typeof effectiveHeightPx === 'number' && effectiveHeightPx > 0) {
    computedStyle.minHeight = `${Math.max(28, Math.min(900, Math.round(effectiveHeightPx)))}px`;
  }

  // Strictly clean output on Split-Screen Preview, Full-Screen Preview, and Published Websites
  if (!ctx.isCreativeCanvas) {
    return (
      <div
        data-layout-element={elementId}
        className={`${inlineBlock ? 'inline-block' : ''} ${className}`}
        style={Object.keys(computedStyle).length > 0 ? computedStyle : undefined}
      >
        {children}
      </div>
    );
  }

  const getZoomScale = () => Math.max(0.4, (ctx.zoomPct || 100) / 100);
  const getStageUnscaledWidth = () => {
    const zoom = getZoomScale();
    const rectW = ctx.stageContainerRef?.current?.getBoundingClientRect().width;
    if (rectW && rectW > 120) {
      return rectW / zoom;
    }
    if (effectiveViewport === 'mobile') return 390;
    if (effectiveViewport === 'tablet') return 768;
    return 960;
  };

  const suppressTrailingClickAfterDrag = () => {
    const swallowClick = (evt: MouseEvent) => {
      evt.stopPropagation();
      evt.preventDefault();
    };
    window.addEventListener('click', swallowClick, { capture: true, once: true });
    window.setTimeout(() => {
      window.removeEventListener('click', swallowClick, { capture: true });
    }, 120);
  };

  const handlePointerDownMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!enableMove || isLayerLocked) return;
    e.preventDefault();
    e.stopPropagation();

    ctx.onSelectElement?.(selection);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startXPct = typeof resolved.layout.xPct === 'number' ? resolved.layout.xPct : 0;
    const startOffsetY =
      typeof resolved.layout.offsetY === 'number' ? resolved.layout.offsetY : 0;
    const zoom = getZoomScale();
    const stageWidth = getStageUnscaledWidth();

    let latestMove = { xPct: startXPct, offsetY: startOffsetY };

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dxUnscaled = (moveEvt.clientX - startClientX) / zoom;
      const dyUnscaled = (moveEvt.clientY - startClientY) / zoom;

      let nextXPct = startXPct + (dxUnscaled / stageWidth) * 100;
      let nextOffsetY = Math.round(startOffsetY + dyUnscaled);

      const snapToGrid = ctx.gridSnapEnabled && !moveEvt.altKey;
      let verticalCenter = false;
      if (Math.abs(nextXPct) < 2.2) {
        nextXPct = 0;
        verticalCenter = true;
      } else if (snapToGrid) {
        nextXPct = Math.round(nextXPct / 2) * 2;
      } else {
        nextXPct = Math.round(nextXPct * 10) / 10;
      }

      if (Math.abs(nextOffsetY) <= 5) {
        nextOffsetY = 0;
      } else if (snapToGrid) {
        nextOffsetY = Math.round(nextOffsetY / 4) * 4;
      }

      nextXPct = Math.max(-45, Math.min(45, nextXPct));
      nextOffsetY = Math.max(-320, Math.min(320, nextOffsetY));

      latestMove = { xPct: nextXPct, offsetY: nextOffsetY };
      setTransientMove(latestMove);
      ctx.onGuidesChange?.({
        verticalCenter,
        horizontalCenter: nextOffsetY === 0,
        snapHint: `X: ${nextXPct}% · Y: ${nextOffsetY}px`,
      });
    };

    const finishDrag = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      cleanupDragRef.current = null;
      suppressTrailingClickAfterDrag();
      setTransientMove(null);
      ctx.onGuidesChange?.({});
      ctx.onCommitElementLayout?.(elementId, {
        positionMode: 'free',
        xPct: latestMove.xPct,
        offsetY: latestMove.offsetY,
      });
      ctx.onSelectElement?.(selection);
    };

    cleanupDragRef.current = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  };

  const handlePointerDownResize = (
    dir: ResizeHandleDirection,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!enableResize || isLayerLocked) return;
    e.preventDefault();
    e.stopPropagation();

    ctx.onSelectElement?.(selection);

    const rect = wrapperRef.current?.getBoundingClientRect();
    const zoom = getZoomScale();
    const stageWidth = getStageUnscaledWidth();
    const initialUnscaledW = rect ? rect.width / zoom : stageWidth * 0.8;
    const initialUnscaledH = rect ? rect.height / zoom : 120;

    const startWidthPct =
      typeof resolved.layout.widthPct === 'number'
        ? resolved.layout.widthPct
        : Math.max(25, Math.min(100, Math.round((initialUnscaledW / stageWidth) * 100)));
    const startHeightPx =
      typeof resolved.layout.heightPx === 'number'
        ? resolved.layout.heightPx
        : Math.max(40, Math.round(initialUnscaledH));
    const aspectRatioLocked = Boolean(resolved.layout.aspectLock);
    const ratio = startWidthPct / Math.max(40, startHeightPx);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let latestSize: { widthPct?: number; heightPx?: number } = {
      widthPct: resolved.layout.widthPct,
      heightPx: resolved.layout.heightPx,
    };

    const affectsX = dir.includes('e') || dir.includes('w');
    const affectsY = dir.includes('s') || dir.includes('n');

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dxUnscaled = (moveEvt.clientX - startClientX) / zoom;
      const dyUnscaled = (moveEvt.clientY - startClientY) / zoom;

      let nextW = startWidthPct;
      let nextH = startHeightPx;

      if (affectsX) {
        const signedDx = dir.includes('w') ? -dxUnscaled : dxUnscaled;
        const deltaPct = (signedDx / stageWidth) * 100 * 1.35;
        nextW = Math.round(Math.max(25, Math.min(100, startWidthPct + deltaPct)));
      }
      if (affectsY) {
        const signedDy = dir.includes('n') ? -dyUnscaled : dyUnscaled;
        nextH = Math.round(Math.max(40, Math.min(840, startHeightPx + signedDy)));
      }

      if (aspectRatioLocked && affectsX && affectsY && ratio > 0) {
        nextH = Math.round(Math.max(40, Math.min(840, nextW / ratio)));
      }

      latestSize = {
        ...(affectsX || aspectRatioLocked ? { widthPct: nextW } : {}),
        ...(affectsY || aspectRatioLocked ? { heightPx: nextH } : {}),
      };
      setTransientSize(latestSize);
      ctx.onGuidesChange?.({
        snapHint: `W: ${nextW}% · H: ${nextH}px`,
      });
    };

    const finishResize = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishResize);
      window.removeEventListener('pointercancel', finishResize);
      cleanupDragRef.current = null;
      suppressTrailingClickAfterDrag();
      setTransientSize(null);
      ctx.onGuidesChange?.({});
      ctx.onCommitElementLayout?.(elementId, latestSize);
      ctx.onSelectElement?.(selection);
    };

    cleanupDragRef.current = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishResize);
      window.removeEventListener('pointercancel', finishResize);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishResize);
    window.addEventListener('pointercancel', finishResize);
  };

  const handleKeyDownNudge = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isSelected || isLayerLocked || !enableMove) return;
    const targetTag = (e.target as HTMLElement)?.tagName;
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;

    e.preventDefault();
    e.stopPropagation();
    const xStep = e.shiftKey ? 5 : 2;
    const yStep = e.shiftKey ? 16 : 6;
    const curX = typeof resolved.layout.xPct === 'number' ? resolved.layout.xPct : 0;
    const curY = typeof resolved.layout.offsetY === 'number' ? resolved.layout.offsetY : 0;
    let nextX = curX;
    let nextY = curY;

    if (e.key === 'ArrowLeft') nextX = Math.max(-45, curX - xStep);
    if (e.key === 'ArrowRight') nextX = Math.min(45, curX + xStep);
    if (e.key === 'ArrowUp') nextY = Math.max(-320, curY - yStep);
    if (e.key === 'ArrowDown') nextY = Math.min(320, curY + yStep);

    ctx.onCommitElementLayout?.(elementId, {
      positionMode: 'free',
      xPct: nextX,
      offsetY: nextY,
    });
  };

  return (
    <div
      ref={wrapperRef}
      data-canvas-element={elementId}
      data-canvas-selected={isSelected ? 'true' : 'false'}
      data-layout-element={elementId}
      tabIndex={0}
      onKeyDown={handleKeyDownNudge}
      onClick={(e) => {
        e.stopPropagation();
        ctx.onSelectElement?.(selection);
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && tag !== 'BUTTON') {
          wrapperRef.current?.focus({ preventScroll: true });
        }
      }}
      style={computedStyle}
      className={`group/canvas relative transition-shadow duration-100 ${
        inlineBlock ? 'inline-block' : ''
      } ${
        isSelected
          ? 'outline-2 outline-[#782F40] outline-offset-2 rounded-xl z-20'
          : 'hover:outline-1 hover:outline-[#B89A5E]/70 hover:outline-dashed hover:outline-offset-2 rounded-xl'
      } ${className}`}
    >
      {/* Selected Top Floating Interactive Handle Bar */}
      {isSelected && (
        <div
          data-canvas-ui="true"
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-8 left-0 z-40 inline-flex items-center gap-1 rounded-lg bg-[#1F1718] text-white px-2 py-1 text-[10px] font-semibold shadow-lg border border-[#B89A5E]/50 whitespace-nowrap select-none"
        >
          {isLayerLocked ? (
            <span className="inline-flex items-center gap-1 text-amber-200 px-1">
              <Lock className="w-3 h-3" />
              <span>Locked</span>
            </span>
          ) : (
            <>
              {enableMove && (
                <button
                  type="button"
                  data-testid={`move-handle-${elementId}`}
                  onPointerDown={handlePointerDownMove}
                  title="Drag to move freely on canvas (or use Arrow keys)"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#782F40] hover:bg-[#933A4F] text-white cursor-grab active:cursor-grabbing"
                >
                  <Move className="w-3 h-3" />
                  <span>Move</span>
                </button>
              )}
              <span className="px-1 opacity-85 truncate max-w-[130px]">{selection.label}</span>
              {(transientMove || transientSize || resolved.hasCustomPositionOrSize) && (
                <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] tabular-nums text-amber-200">
                  {transientSize
                    ? `${transientSize.widthPct ?? effectiveWidthPct ?? 100}% × ${
                        transientSize.heightPx ?? effectiveHeightPx ?? 'auto'
                      }px`
                    : `${effectiveXPct}% · ${effectiveOffsetY}px`}
                </span>
              )}
              {resolved.hasCustomPositionOrSize && (
                <button
                  type="button"
                  data-testid={`reset-layout-${elementId}`}
                  onClick={() => ctx.onCommitElementLayout?.(elementId, null)}
                  title="Reset position and size"
                  className="p-0.5 rounded hover:bg-white/15 text-amber-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* 8-Point Interactive Resize Handles (Corners + Edges) */}
      {isSelected && enableResize && !isLayerLocked && (
        <div data-canvas-ui="true" className="pointer-events-none">
          {RESIZE_HANDLE_META.map((h) => (
            <button
              key={h.dir}
              type="button"
              data-testid={`resize-handle-${elementId}-${h.dir}`}
              aria-label={h.label}
              onPointerDown={(e) => handlePointerDownResize(h.dir, e)}
              onClick={(e) => e.stopPropagation()}
              style={{ cursor: h.cursor }}
              className={`pointer-events-auto absolute ${h.className} z-40 w-3 h-3 rounded-xs bg-white border-2 border-[#782F40] shadow-sm hover:scale-125 transition-transform`}
            />
          ))}
        </div>
      )}

      {children}
    </div>
  );
};
