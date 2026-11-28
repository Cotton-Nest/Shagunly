import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  INITIAL_AARAV_ANANYA_DEMO,
  SHAGUNLY_BRAND,
  SHAGUNLY_FAQS,
  WEDDING_THEMES,
} from './src/data/shagunlyData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '3000', 10);
const isProduction = process.env.NODE_ENV === 'production';

// Server-side trusted administrator registry (independent of Cotton Nest)
const TRUSTED_SUPER_ADMIN_EMAILS = new Set<string>([
  'adityaa.451485@gmail.com',
  'superadmin@shagunly.in',
  'founder@shagunly.in',
  ...(process.env.SHAGUNLY_SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB strict ceiling

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const IMAGES_DIR = path.join(__dirname, 'public', 'images');
  const ASSETS_IMAGES_DIR = path.join(__dirname, 'src', 'assets', 'images');

  if (fs.existsSync(IMAGES_DIR)) {
    app.use('/images', express.static(IMAGES_DIR));
  }
  if (fs.existsSync(ASSETS_IMAGES_DIR)) {
    app.use('/src/assets/images', express.static(ASSETS_IMAGES_DIR));
    app.use('/images', express.static(ASSETS_IMAGES_DIR));
  }

  const shagunlyCloudinaryCloudName = (process.env.SHAGUNLY_CLOUDINARY_CLOUD_NAME || '').trim();
  const shagunlyCloudinaryApiKey = (process.env.SHAGUNLY_CLOUDINARY_API_KEY || '').trim();
  const shagunlyCloudinaryApiSecret = (process.env.SHAGUNLY_CLOUDINARY_API_SECRET || '').trim();
  const shagunlyCloudinaryPreset = (process.env.SHAGUNLY_CLOUDINARY_UPLOAD_PRESET || 'shagunly_weddings_signed').trim();

  // Guard: Refuse any legacy Cotton Nest Cloudinary preset or cloud name
  const isCloudinaryIsolatedAndConfigured =
    Boolean(shagunlyCloudinaryCloudName && shagunlyCloudinaryApiKey && shagunlyCloudinaryApiSecret) &&
    !shagunlyCloudinaryCloudName.toLowerCase().includes('cotton') &&
    !shagunlyCloudinaryPreset.toLowerCase().includes('cotton');

  // Shagunly App Configuration (Step 3 — Independent Firebase Spark & Super Admin Governance)
  app.get('/api/config', (_req, res) => {
    res.json({
      brand: SHAGUNLY_BRAND.name,
      mode: 'step3-firebase-spark-multi-tenant',
      firebaseConnected: true,
      firebaseProjectId: 'gen-lang-client-0838797128',
      firestoreDatabaseId: 'ai-studio-shugunly-2c225eb2-965b-40b1-9f37-63b5c34d431a',
      cloudinaryConnected: isCloudinaryIsolatedAndConfigured,
      paymentsActive: false,
      defaultServiceFeePercent: SHAGUNLY_BRAND.defaultServiceFeePercent,
      appUrl: process.env.APP_URL || '',
    });
  });

  // Trusted Server-Side RBAC Verification Endpoint
  app.post('/api/admin/verify', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const emailVerified = Boolean(req.body?.emailVerified);
    if (!email || !emailVerified || !TRUSTED_SUPER_ADMIN_EMAILS.has(email)) {
      res.status(403).json({
        authorized: false,
        role: 'public_guest',
        reason: 'Access denied: Verified ShagunShri Super Admin authorization required.',
      });
      return;
    }
    const role = email === 'adityaa.451485@gmail.com' || email === 'founder@shagunly.in'
      ? 'platform_owner'
      : 'platform_admin';
    res.json({
      authorized: true,
      email,
      role,
      verifiedAt: Date.now(),
    });
  });

  // Isolated Demo Wedding Data Endpoint (Aarav & Ananya)
  app.get('/api/demo-wedding', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(INITIAL_AARAV_ANANYA_DEMO);
  });

  // Curated Wedding Themes Endpoint
  app.get('/api/themes', (_req, res) => {
    res.json(WEDDING_THEMES);
  });

  // FAQs Endpoint
  app.get('/api/faqs', (_req, res) => {
    res.json(SHAGUNLY_FAQS);
  });

  // Independent Shagunly Cloudinary Signed Upload Endpoint (Zero Cotton Nest Reuse)
  app.post('/api/cloudinary-sign', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || 'demo').replace(/[^a-zA-Z0-9_-]/g, '');
    const category = String(req.body?.category || 'gallery').replace(/[^a-zA-Z0-9_-]/g, '');
    const mimeType = String(req.body?.mimeType || 'image/jpeg').toLowerCase();
    const fileSizeBytes = Number(req.body?.fileSizeBytes || 0);

    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      res.status(400).json({
        configured: isCloudinaryIsolatedAndConfigured,
        error: 'Unsupported image format. Only JPG, PNG, and WebP photographs are allowed.',
      });
      return;
    }

    if (fileSizeBytes > MAX_UPLOAD_BYTES) {
      res.status(400).json({
        configured: isCloudinaryIsolatedAndConfigured,
        error: 'Photograph exceeds the 5 MB maximum upload size limit.',
      });
      return;
    }

    const folder = `shagunly/weddings/${weddingId}/${category}`;

    if (!isCloudinaryIsolatedAndConfigured) {
      res.status(200).json({
        configured: false,
        mode: 'shagunly-curated-cdn-fallback',
        folder,
        error:
          'Independent ShagunShri Cloudinary credentials (SHAGUNLY_CLOUDINARY_*) are not yet configured in environment variables. Using curated ShagunShri CDN photograph.',
      });
      return;
    }

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}&upload_preset=${shagunlyCloudinaryPreset}${shagunlyCloudinaryApiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    res.status(200).json({
      configured: true,
      cloudName: shagunlyCloudinaryCloudName,
      apiKey: shagunlyCloudinaryApiKey,
      uploadPreset: shagunlyCloudinaryPreset,
      folder,
      timestamp,
      signature,
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShagunShri server running on http://0.0.0.0:${PORT} (Independent Firebase Spark Mode)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShagunShri server:', err);
});
