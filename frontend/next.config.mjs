import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
  reactStrictMode: true,
  assetPrefix: process.env.NEXT_ASSET_PREFIX || undefined,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: Number(process.env.NEXT_IMAGE_CACHE_TTL_SECONDS || 2678400),
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1536, 1920],
    imageSizes: [64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.popiplug.com' },
      { protocol: 'https', hostname: 'storage.popiplug.com' },
      { protocol: 'https', hostname: 'upload.popiplug.com' },
      { protocol: 'https', hostname: 'popiplug.com' },
      { protocol: 'https', hostname: 'www.popiplug.com' },
      ...(cdnUrl ? [{ protocol: 'https', hostname: new URL(cdnUrl).hostname }] : [])
    ]
  },
  async headers() {
    /* Em dev os nomes dos chunks nao levam hash, por isso um cache
       "immutable" de 1 ano faz o browser servir sempre o page.js antigo
       (bundle stale recorrente). So em producao e que faz sentido. */
    const isDev = process.env.NODE_ENV !== 'production';
    return [
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: isDev
              ? 'no-store, no-cache, must-revalidate'
              : 'public, max-age=31536000, immutable'
          }
        ]
      },
      {
        source: '/:all*(svg|jpg|jpeg|png|webp|avif|gif|ico|woff|woff2)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2678400, stale-while-revalidate=86400' },
          { key: 'X-POPIPLUG-CDN-Ready', value: 'true' }
        ]
      }
    ];
  },
  async redirects() {
    return [
      {
        source: '/pt-pt/akool-edge',
        destination: '/pt-pt/popiplug-edge',
        permanent: true
      }
    ];
  }
};

export default nextConfig;
