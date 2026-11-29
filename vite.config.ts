import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { PUBLIC_SUBROUTES, ROUTE_SEO_MAP } from './src/data/seoRoutes.ts';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Generates static HTML entry points for ShagunShri public subroutes during build.
 */
function shagunShriRouteHtmlPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'shagunshri-route-html',
    apply: 'build',
    configResolved(resolvedConfig) {
      outDir = resolvedConfig.build.outDir || 'dist';
    },
    async closeBundle() {
      const distRoot = path.resolve(import.meta.dirname, outDir);
      const baseHtmlPath = path.join(distRoot, 'index.html');
      if (!fs.existsSync(baseHtmlPath)) return;

      const baseHtml = fs.readFileSync(baseHtmlPath, 'utf-8');

      for (const routeSlug of PUBLIC_SUBROUTES) {
        const meta = ROUTE_SEO_MAP[routeSlug];
        const safeTitle = escapeHtmlAttr(meta.title);
        const safeDesc = escapeHtmlAttr(meta.description);

        const routeHtml = baseHtml
          .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
            `<meta name="description" content="${safeDesc}" />`
          )
          .replace(
            /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:title" content="${safeTitle}" />`
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
            `<meta property="og:description" content="${safeDesc}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
            `<meta name="twitter:title" content="${safeTitle}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
            `<meta name="twitter:description" content="${safeDesc}" />`
          );

        const routeDir = path.join(distRoot, routeSlug);
        fs.mkdirSync(routeDir, { recursive: true });
        fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf-8');
      }

      // Copy curated ShagunShri static images into dist/src/assets/images and dist/images for Vercel static hosting
      const srcImagesDir = path.resolve(import.meta.dirname, 'src', 'assets', 'images');
      if (fs.existsSync(srcImagesDir)) {
        const distSrcImagesDir = path.join(distRoot, 'src', 'assets', 'images');
        const distPublicImagesDir = path.join(distRoot, 'images');
        fs.mkdirSync(distSrcImagesDir, { recursive: true });
        fs.mkdirSync(distPublicImagesDir, { recursive: true });
        for (const fileName of fs.readdirSync(srcImagesDir)) {
          const srcFile = path.join(srcImagesDir, fileName);
          if (fs.statSync(srcFile).isFile()) {
            fs.copyFileSync(srcFile, path.join(distSrcImagesDir, fileName));
            fs.copyFileSync(srcFile, path.join(distPublicImagesDir, fileName));
          }
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: [
          'favicon.svg',
          'icon.svg',
          'logo-shagunshri-light.svg',
          'logo-shagunshri-dark.svg',
          'logo-shagunshri-transparent.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'ShagunShri — Shagun se sapno tak...',
          short_name: 'ShagunShri',
          description:
            'Create your personalised wedding website with ShagunShri. Let your loved ones contribute meaningful wedding gifts towards your dreams and new beginnings.',
          theme_color: '#782F40',
          background_color: '#FAF7F2',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/sitemap\.xml$/i,
            /^\/robots\.txt$/i,
            /\/[^/?]+\.(?:js|css|png|jpg|jpeg|webp|svg|ico|json|webmanifest|woff|woff2|xml|txt)$/i,
          ],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'shagunshri-google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'shagunshri-gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:webp|png|jpg|jpeg|svg)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'shagunshri-images-runtime-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      shagunShriRouteHtmlPlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
