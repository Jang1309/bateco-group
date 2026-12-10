import bundleAnalyzer from '@next/bundle-analyzer'
import type { NextConfig } from 'next/dist/server/config-shared'
import createNextIntlPlugin from 'next-intl/plugin'

import '@/configs/env'
import { CMS_MEDIA_CSP } from '@/lib/cms-media'

const withNextIntl = createNextIntlPlugin()
const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const securityHeaders = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "media-src 'self' blob: https:",
      "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
      "frame-src 'self' https://www.google.com https://maps.google.com https://www.youtube.com https://www.youtube-nocookie.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  // Cho phép mở dev server từ điện thoại / máy khác qua IP LAN
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],

  images: {
    // AVIF trước WebP — browser chọn format nhỏ hơn (~30–50% so với PNG gốc CMS)
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2678400,
    // Trên server IIS, cms.bateco-investment.vn trỏ về 127.0.0.1 (file hosts)
    // → phải cho phép IP nội bộ cả ở production, nếu không ảnh WordPress bị chặn
    dangerouslyAllowLocalIP: true,
    // Giới hạn domain được tải ảnh (an toàn hơn '**')
    remotePatterns: [
      { protocol: 'https', hostname: 'cms.bateco-investment.vn' },
      { protocol: 'http', hostname: 'cms.bateco-investment.vn' },
      { protocol: 'https', hostname: 'cms.bateco.vn' },
      { protocol: 'http', hostname: 'cms.bateco.vn' },
      // CMS chạy local lúc dev
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
    ],
    // Card / thumb / sidebar — tránh upscale không cần thiết
    imageSizes: [64, 96, 128, 256, 384, 640],
    // Hero / full-bleed — khớp breakpoints layout
    deviceSizes: [430, 640, 768, 1080, 1280, 1600, 1920],
  },

  reactStrictMode: false,
  output: 'standalone',
  poweredByHeader: false,

  turbopack: {
    rules: {
      '*': {
        condition: {
          all: [
            'browser',
            { path: /\/next\/dist\/(?:client\/app-bootstrap|compiled\/process\/browser)\.js$/ },
          ],
        },
        loaders: ['./scripts/hide-next-version.js'],
      },
    },
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/media/:path*',
        headers: [{ key: 'Content-Security-Policy', value: CMS_MEDIA_CSP }],
      },
    ]
  },

  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  experimental: {
    agentUpgrade: 'security',
    webVitalsAttribution: ['CLS', 'LCP'],
    // next-intl rewrite (/tin-tuc → /vi/tin-tuc) làm lệch hash header RSC
    // → prefetch Link bị 307?_rsc=... lặp vô hạn. Tắt validate để cắt vòng đó.
    validateRSCRequestHeaders: false,
  },

  typescript: {
    ignoreBuildErrors: true,
  },
}

// ANALYZE=true pnpm build

export default withBundleAnalyzer(withNextIntl(nextConfig))
