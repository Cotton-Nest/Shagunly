/**
 * Shagunly Cloudinary Sign Handler (Step 1 — Disconnected Demonstration Mode)
 *
 * Cotton Nest credentials and folders (`cotton_nest/*`) have been removed.
 * Returns `configured: false` in Step 1 so no external media uploads occur.
 */

export function getCloudinaryConfig() {
  return null;
}

export default async function handler(_req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.status(200).json({
    configured: false,
    mode: 'isolated-demo',
    error: 'Cloudinary external media storage is disconnected during Step 1 Demonstration Mode.',
  });
}
