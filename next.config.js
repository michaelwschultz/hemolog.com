import { readFileSync } from 'node:fs'
import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const { version: appVersion } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
)

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Inline the package version for client components. `npm_package_version`
  // is not exposed to the browser bundle.
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  // Image optimization settings
  images: {
    // Use remotePatterns instead of deprecated 'domains' for better security and flexibility
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**', // Allow all paths on this hostname
      },
      {
        protocol: 'https',
        hostname: 'fonts.gstatic.com',
        pathname: '/**', // Allow all paths on this hostname
      },
      {
        protocol: 'https',
        hostname: 'assets.onedollarstats.com',
        pathname: '/**',
      },
    ],
    // Optimize image loading
    formats: ['image/webp', 'image/avif'],
    // Set reasonable limits to prevent abuse
    minimumCacheTTL: 60,
  },

  async redirects() {
    return [
      {
        source: '/home',
        has: [{ type: 'query', key: 'tab', value: 'profile' }],
        destination: '/app/profile',
        permanent: true,
      },
      {
        source: '/home',
        has: [{ type: 'query', key: 'tab', value: 'feedback' }],
        destination: '/app/feedback',
        permanent: true,
      },
      {
        source: '/home',
        destination: '/app',
        permanent: true,
      },
    ]
  },

  // Custom headers for security and CORS
  async headers() {
    return [
      {
        // Keep crawlers (incl. AI bots) out of emergency responder pages
        source: '/emergency/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noai, noimageai' },
        ],
      },
      {
        // Apply to all API routes
        source: '/api/:path*',
        headers: [
          // CORS headers - restrict origin in production for security
          {
            key: 'Access-Control-Allow-Origin',
            value:
              process.env.NODE_ENV === 'production'
                ? process.env.ALLOWED_ORIGINS || 'https://hemolog.com'
                : '*',
          },
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value:
              'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version',
          },
          // Additional security headers
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },

  experimental: {
    agentUpgrade: 'security',
  },

  // Production optimizations
  // ...(process.env.NODE_ENV === 'production' && {
  //   // // Enable standalone output for better deployment
  //   // output: 'standalone',
  //   // // Compress responses
  //   compress: true,
  // }),
}

export default withBundleAnalyzer(nextConfig)
