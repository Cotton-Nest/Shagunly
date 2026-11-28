import type React from 'react';

export const DEFAULT_SHAGUNLY_IMAGE = '/src/assets/images/shagunly_hero_wedding_1795844178760.jpg';

export function isCloudinaryImageUploadUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(url.trim());
}

export function optimizeCloudinaryImageUrl(url: string, width: number = 650): string {
  if (!isCloudinaryImageUploadUrl(url)) return url;
  const safeWidth = Number.isFinite(width) && width > 0 ? Math.round(width) : 650;
  const trimmed = url.trim();
  const marker = '/image/upload/';
  const idx = trimmed.toLowerCase().indexOf(marker);
  if (idx === -1) return trimmed;

  const prefix = trimmed.slice(0, idx + marker.length);
  const rest = trimmed.slice(idx + marker.length);
  return `${prefix}f_auto,q_auto,c_limit,w_${safeWidth}/${rest}`;
}

export function getCloudinarySrcSet(
  url?: string | null,
  widths: number[] = [400, 650, 960]
): string | undefined {
  if (!url || !isCloudinaryImageUploadUrl(url)) return undefined;
  const validWidths = widths.filter((w) => Number.isFinite(w) && w > 0);
  if (validWidths.length === 0) return undefined;
  return validWidths.map((w) => `${optimizeCloudinaryImageUrl(url, w)} ${Math.round(w)}w`).join(', ');
}

export function resolveShagunlyImage(src?: string | null): string {
  if (!src || typeof src !== 'string' || src.trim() === '') {
    return DEFAULT_SHAGUNLY_IMAGE;
  }
  return src.trim();
}

export function handleImageFallback(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  if (target.src !== DEFAULT_SHAGUNLY_IMAGE && !target.src.endsWith(DEFAULT_SHAGUNLY_IMAGE)) {
    target.src = DEFAULT_SHAGUNLY_IMAGE;
  }
}
