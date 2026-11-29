import { app } from '../server';

/**
 * ShagunShri Unified Vercel Serverless API Entry Point
 *
 * Routes all `/api/*` requests to the hardened ShagunShri Express API router:
 * - Stateless serverless security guarantees (never relies on persistent serverless memory)
 * - Real payments, membership purchases, and production QR mutations disabled
 * - Synthetic demonstration records only for payment testing
 * - Server-side Cloudinary upload signing (API secret never exposed to client)
 * - Firebase Admin ID token verification for Super Admin RBAC
 */
export default function handler(req: any, res: any) {
  if (typeof req.url === 'string' && !req.url.startsWith('/api/') && req.url !== '/api') {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  return app(req, res);
}
