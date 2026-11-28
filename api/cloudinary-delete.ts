export default async function handler(_req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.status(200).json({
    configured: false,
    mode: 'isolated-demo',
    error: 'Cloudinary asset deletion is disabled during Step 1 Demonstration Mode.',
  });
}
