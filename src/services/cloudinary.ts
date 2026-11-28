/**
 * Shagunly Cloudinary Media Architecture (Step 1 — Disconnected Demonstration Mode)
 *
 * Retains the reusable media upload & optimization architecture while completely
 * disconnecting Cotton Nest folders and credentials during Step 1.
 */

export interface CloudinaryUploadResponse {
  url: string;
  public_id?: string;
  width?: number;
  height?: number;
  format?: string;
  resource_type?: 'image' | 'video' | string;
  provider: 'local-demo';
}

export function isCloudinaryUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.startsWith('https://res.cloudinary.com/') || url.startsWith('http://res.cloudinary.com/');
}

export async function checkCloudinaryConfig(): Promise<{
  configured: boolean;
  mode: 'isolated-demo';
  message: string;
}> {
  return {
    configured: false,
    mode: 'isolated-demo',
    message: 'Cloudinary external uploads are disabled in Step 1 Demonstration Mode.',
  };
}

export async function uploadToCloudinary(mediaInput: File | string): Promise<CloudinaryUploadResponse> {
  if (typeof mediaInput === 'string') {
    return {
      url: mediaInput,
      provider: 'local-demo',
      resource_type: 'image',
    };
  }

  const localUrl = URL.createObjectURL(mediaInput);
  return {
    url: localUrl,
    public_id: `shagunly/demo_${Date.now()}`,
    provider: 'local-demo',
    resource_type: 'image',
  };
}
