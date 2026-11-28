import React, { useState } from 'react';
import {
  DEFAULT_SHAGUNLY_IMAGE,
  getCloudinarySrcSet,
  isCloudinaryImageUploadUrl,
  optimizeCloudinaryImageUrl,
  resolveShagunlyImage,
} from '../utils/imageUrl';

export interface OptimizedPictureProps {
  src?: string | null;
  alt: string;
  sizes?: string;
  targetWidth?: number;
  cloudinaryWidths?: number[];
  width?: number | string;
  height?: number | string;
  className?: string;
  pictureClassName?: string;
  style?: React.CSSProperties;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  draggable?: boolean;
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

/**
 * Resilient responsive image component for Shagunly with built-in fallback container.
 */
export const OptimizedPicture: React.FC<OptimizedPictureProps> = ({
  src,
  alt,
  sizes,
  targetWidth = 800,
  cloudinaryWidths = [400, 800, 1200],
  width,
  height,
  className = '',
  pictureClassName = 'contents',
  style,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  referrerPolicy = 'no-referrer',
  draggable,
  onLoad,
  onError,
}) => {
  const resolved = resolveShagunlyImage(src);
  const [hasFailed, setHasFailed] = useState(false);

  const isCloud = isCloudinaryImageUploadUrl(resolved);
  const cloudinarySrcSet = isCloud ? getCloudinarySrcSet(resolved, cloudinaryWidths) : undefined;
  const finalSrc = isCloud ? optimizeCloudinaryImageUrl(resolved, targetWidth) : resolved;

  if (hasFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] p-6 text-center ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <span className="font-serif-luxury text-lg font-semibold text-[#782F40]">{alt}</span>
        <span className="text-xs text-[#262626]/60 mt-1">ShagunShri Celebration Visual</span>
      </div>
    );
  }

  return (
    <picture className={pictureClassName}>
      {cloudinarySrcSet && <source srcSet={cloudinarySrcSet} sizes={sizes} />}
      <img
        src={finalSrc || DEFAULT_SHAGUNLY_IMAGE}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        referrerPolicy={referrerPolicy}
        draggable={draggable}
        style={style}
        className={className}
        onLoad={onLoad}
        onError={(e) => {
          setHasFailed(true);
          onError?.(e);
        }}
      />
    </picture>
  );
};
