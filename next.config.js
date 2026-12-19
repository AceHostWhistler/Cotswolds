/** @type {import('next').NextConfig} */
const { i18n } = require('./next-i18next.config');

const nextConfig = {
  reactStrictMode: true,
  // swcMinify is no longer needed in Next.js 15
  i18n: {
    ...i18n,
    localeDetection: false
  },
  // Configure sitemap generation
  async rewrites() {
    return [
      {
        source: '/sitemap.xml',
        destination: '/api/sitemap',
      },
    ];
  },
  // Performance optimizations
  compress: true, // Enable gzip compression
  poweredByHeader: false, // Remove the `X-Powered-By` header
  productionBrowserSourceMaps: false, // Disable source maps in production for smaller bundles
  
  // Enable compiler optimizations
  compiler: {
    // Remove console.log in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  
  // Cache and header optimizations
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            // Browsers re-check pages on every visit (so a new deploy shows at once);
            // Vercel's CDN keeps them for an hour and is cleared on each deploy.
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
          },
        ],
      },
      {
        // Never cache API responses, errors included.
        source: '/private-booking/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
      {
        // Cache static assets longer
        source: '/(images|photos|videos|favicons)/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'Vary',
            value: 'Accept-Encoding',
          },
        ],
      },
      {
        // Cache fonts
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'Vary',
            value: 'Accept-Encoding',
          },
        ],
      },
      {
        // Cache optimized images
        source: '/_next/image',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=31536000',
          },
          {
            key: 'Vary',
            value: 'Accept',
          },
        ],
      },
    ];
  },
  
  images: {
    // Enable image optimization for better performance
    unoptimized: false,
    // Set reasonable device sizes for responsive images
    deviceSizes: [320, 480, 640, 750, 828, 1080, 1200, 1920, 2048],
    // Set image sizes for the Image component
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Configure image formats - prioritize WebP and AVIF for modern browsers
    formats: ['image/webp', 'image/avif'],
    // Decrease cache TTL for more frequent updates but with caching benefit
    minimumCacheTTL: 60 * 60 * 24 * 7, // 7 days
    // Configure remote patterns
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'vumbnail.com',
        pathname: '/**',
      }
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  
  // Optimize font loading
  optimizeFonts: true,
  
  // Experimental features for better performance - using only stable options
  experimental: {
    // Improve page loading performance with stable option
    scrollRestoration: true,
    // node-ical loads these through ESM imports that Vercel's file tracing misses.
    outputFileTracingIncludes: {
      '/api/booking/*': [
        './node_modules/node-ical/**',
        './node_modules/rrule-temporal/**',
        './node_modules/temporal-polyfill/**',
        './node_modules/temporal-spec/**',
        './node_modules/temporal-utils/**',
      ],
    },
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'reelroom.ca' }],
        destination: 'https://www.reelroom.ca/:path*',
        permanent: true,
      },
      {
        source: '/contact',
        destination: '/book-now',
        permanent: true,
      },
      {
        source: '/reservations',
        destination: '/book-now',
        permanent: true,
      },
      {
        source: '/privacy-policy',
        destination: '/privacy',
        permanent: true,
      },
      {
        source: '/legal-disclaimer',
        destination: '/terms',
        permanent: true,
      },
      {
        source: '/media-and-gallery',
        destination: '/media',
        permanent: true,
      },
      {
        source: '/media-gallery',
        destination: '/media',
        permanent: true,
      },
      {
        source: '/videos',
        destination: '/media',
        permanent: true,
      },
    ];
  },
}

module.exports = nextConfig
