/**
 * ShagunShri Isolated Cloudinary Media Architecture
 *
 * Strictly isolated from Cotton Nest folders/credentials.
 * - Requests signed upload parameters from server `POST /api/cloudinary-sign`
 * - Enforces JPG, PNG, and WebP formats and <= 5 MB file size
 * - Never writes Base64 `data:image/...` strings into Firestore or public state
 * - Provides responsive Cloudinary transform URLs (`w_,h_,c_fill,g_auto,f_auto,q_auto`)
 *   and curated HTTPS ShagunShri CDN fallback photographs when credentials are absent.
 */
import { SHAGUNLY_IMAGES, type CoverImageTransform } from '../data/shagunlyData';

export const ALLOWED_STUDIO_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_STUDIO_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export type StudioMediaCategory =
  | 'hero'
  | 'portrait'
  | 'gallery'
  | 'wishlist'
  | 'background'
  | 'memories';

export interface CloudinaryUploadResponse {
  url: string;
  public_id?: string;
  width?: number;
  height?: number;
  format?: string;
  resource_type?: 'image' | string;
  provider: 'cloudinary-signed' | 'shagunly-curated-cdn' | 'validated-https';
  message?: string;
}

export interface CloudinarySignResult {
  configured: boolean;
  mode?: string;
  cloudName?: string;
  apiKey?: string;
  uploadPreset?: string;
  folder?: string;
  timestamp?: number;
  signature?: string;
  error?: string;
}

export const CURATED_STUDIO_GALLERY_ASSETS: {
  id: string;
  label: string;
  category: StudioMediaCategory;
  url: string;
}[] = [
  {
    id: 'curated_couple_portrait',
    label: 'Heritage Couple Portrait',
    category: 'portrait',
    url: SHAGUNLY_IMAGES.demoCouple,
  },
  {
    id: 'curated_mandap_hero',
    label: 'Royal Mandap Courtyard',
    category: 'hero',
    url: SHAGUNLY_IMAGES.heroWedding,
  },
  {
    id: 'curated_palace_courtyard',
    label: 'Jaipur Palace Courtyard',
    category: 'background',
    url: SHAGUNLY_IMAGES.themePalace,
  },
  {
    id: 'curated_honeymoon_villa',
    label: 'Udaipur Lakefront Evening',
    category: 'gallery',
    url: SHAGUNLY_IMAGES.goalHoneymoon,
  },
  {
    id: 'curated_sanctuary_home',
    label: 'Warm Family Home Gathering',
    category: 'memories',
    url: SHAGUNLY_IMAGES.goalHome,
  },
  {
    id: 'curated_festive_feast',
    label: 'Festive Celebration Feast',
    category: 'gallery',
    url: SHAGUNLY_IMAGES.goalCulinary,
  },
];

export function isCloudinaryUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.startsWith('https://res.cloudinary.com/') || url.startsWith('http://res.cloudinary.com/');
}

export function isSafeStudioMediaUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:image') || trimmed.startsWith('javascript:')) {
    return false;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('/src/assets/')) {
    return true;
  }
  return false;
}

export function pickCuratedFallbackForCategory(category: StudioMediaCategory): string {
  switch (category) {
    case 'portrait':
    case 'hero':
      return SHAGUNLY_IMAGES.demoCouple;
    case 'background':
      return SHAGUNLY_IMAGES.themePalace;
    case 'wishlist':
      return SHAGUNLY_IMAGES.goalHome;
    case 'memories':
      return SHAGUNLY_IMAGES.goalCulinary;
    case 'gallery':
      return SHAGUNLY_IMAGES.goalHoneymoon;
    default:
      return SHAGUNLY_IMAGES.demoCouple;
  }
}

export function validateStudioImageFile(file: File): { valid: boolean; error?: string } {
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_STUDIO_IMAGE_MIMES.has(mime)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please choose a JPG, PNG, or WebP photograph.',
    };
  }
  if (file.size > MAX_STUDIO_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Photograph exceeds the 5 MB maximum upload size limit.',
    };
  }
  return { valid: true };
}

export async function checkCloudinaryConfig(
  weddingId = 'demo',
  category: StudioMediaCategory = 'hero'
): Promise<CloudinarySignResult> {
  try {
    const res = await fetch('/api/cloudinary-sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        weddingId,
        category,
        mimeType: 'image/jpeg',
        fileSizeBytes: 1024,
      }),
    });
    const data = (await res.json()) as CloudinarySignResult;
    return data;
  } catch {
    return {
      configured: false,
      mode: 'shagunly-curated-cdn-fallback',
      error: 'Cloudinary signing endpoint unreachable; using curated ShagunShri CDN assets.',
    };
  }
}

export async function uploadStudioImage(params: {
  fileOrUrl: File | string;
  weddingId: string;
  category: StudioMediaCategory;
}): Promise<CloudinaryUploadResponse> {
  const { fileOrUrl, weddingId, category } = params;

  if (typeof fileOrUrl === 'string') {
    const clean = fileOrUrl.trim();
    if (!isSafeStudioMediaUrl(clean)) {
      throw new Error('Only clean HTTPS URLs or ShagunShri gallery assets are permitted (no Base64 data URIs).');
    }
    return {
      url: clean,
      provider: isCloudinaryUrl(clean) ? 'cloudinary-signed' : 'validated-https',
      resource_type: 'image',
    };
  }

  const check = validateStudioImageFile(fileOrUrl);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid photograph file.');
  }

  const signRes = await fetch('/api/cloudinary-sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      weddingId,
      category,
      mimeType: fileOrUrl.type || 'image/jpeg',
      fileSizeBytes: fileOrUrl.size,
    }),
  });

  const signData = (await signRes.json()) as CloudinarySignResult;
  if (!signRes.ok) {
    throw new Error(signData.error || 'Upload validation rejected.');
  }

  if (
    signData.configured &&
    signData.cloudName &&
    signData.apiKey &&
    signData.signature &&
    signData.timestamp &&
    signData.folder
  ) {
    const form = new FormData();
    form.append('file', fileOrUrl);
    form.append('api_key', signData.apiKey);
    form.append('timestamp', String(signData.timestamp));
    form.append('signature', signData.signature);
    form.append('folder', signData.folder);
    if (signData.uploadPreset) {
      form.append('upload_preset', signData.uploadPreset);
    }

    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/image/upload`,
      { method: 'POST', body: form }
    );
    const cloudJson = await cloudRes.json();
    if (cloudRes.ok && typeof cloudJson.secure_url === 'string') {
      return {
        url: cloudJson.secure_url,
        public_id: cloudJson.public_id,
        width: cloudJson.width,
        height: cloudJson.height,
        format: cloudJson.format,
        resource_type: 'image',
        provider: 'cloudinary-signed',
      };
    }
    throw new Error(cloudJson?.error?.message || 'Cloudinary upload failed.');
  }

  // Fallback when SHAGUNLY_CLOUDINARY_* env vars are not configured on Starter Tier:
  // Never store a blob:/data: URI in Firestore; assign a clean curated HTTPS/asset image and surface clear message.
  const fallbackUrl = pickCuratedFallbackForCategory(category);
  return {
    url: fallbackUrl,
    public_id: signData.folder ? `${signData.folder}/curated_fallback` : undefined,
    provider: 'shagunly-curated-cdn',
    resource_type: 'image',
    message:
      signData.error ||
      'Validated image format & size; using curated ShagunShri asset until Cloudinary env vars are active.',
  };
}

/**
 * Legacy helper signature preserved for backwards compatibility.
 */
export async function uploadToCloudinary(
  mediaInput: File | string,
  weddingId = 'demo',
  category: StudioMediaCategory = 'gallery'
): Promise<CloudinaryUploadResponse> {
  return uploadStudioImage({ fileOrUrl: mediaInput, weddingId, category });
}

export function buildOptimizedStudioImageUrl(
  rawUrl: string,
  transform?: Partial<CoverImageTransform>,
  width = 1200
): string {
  if (!rawUrl || !isSafeStudioMediaUrl(rawUrl)) {
    return SHAGUNLY_IMAGES.heroWedding;
  }
  if (!isCloudinaryUrl(rawUrl)) {
    return rawUrl;
  }

  const ratioMap: Record<string, { w: number; h: number }> = {
    '16:9': { w: width, h: Math.round((width * 9) / 16) },
    '4:3': { w: width, h: Math.round((width * 3) / 4) },
    '1:1': { w: width, h: width },
    '3:4': { w: Math.round((width * 3) / 4), h: width },
  };
  const dims = ratioMap[transform?.aspectRatio || '16:9'] || ratioMap['16:9'];
  const gravity =
    transform?.focalPoint === 'top'
      ? 'g_north'
      : transform?.focalPoint === 'bottom'
      ? 'g_south'
      : transform?.focalPoint === 'left'
      ? 'g_west'
      : transform?.focalPoint === 'right'
      ? 'g_east'
      : 'g_auto';

  const transformSegment = `c_fill,${gravity},w_${dims.w},h_${dims.h},f_auto,q_auto`;
  return rawUrl.replace('/image/upload/', `/image/upload/${transformSegment}/`);
}

export function getImageObjectPositionCss(focalPoint?: CoverImageTransform['focalPoint']): string {
  switch (focalPoint) {
    case 'top':
      return '50% 18%';
    case 'bottom':
      return '50% 82%';
    case 'left':
      return '22% 50%';
    case 'right':
      return '78% 50%';
    case 'center':
    default:
      return '50% 50%';
  }
}
