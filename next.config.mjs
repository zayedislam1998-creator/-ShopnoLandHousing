import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  poweredByHeader: false,
  experimental: { cpus: 2 },
  async redirects() {
    return [
      { source: '/admin', destination: '/admin/dashboards/analytics', permanent: false },
      { source: '/admin/auth/sign-in', destination: '/account/login', permanent: false },
      { source: '/admin/auth/sign-up', destination: '/account/register', permanent: false },
      { source: '/admin/auth/lock-screen', destination: '/account/login', permanent: false },
      { source: '/test', destination: '/properties', permanent: false },
      { source: '/:demo(index2|index3|index4)', destination: '/', permanent: false },
      { source: '/:demo(property-details-v1|property-details-v2|property-details-v3|property-details-v4|property-halfmap-grid|property-halfmap-list|sidebar-grid|sidebar-list|topmap-grid|topmap-list|search-result)', destination: '/properties', permanent: false },
      { source: '/:demo(blog-detail|blog-grid)', destination: '/blog', permanent: false },
      { source: '/:demo(pricing|loan-caculator|faq)', destination: '/contact', permanent: false },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: '/uploads/:folder/:file', destination: '/api/media-files/:folder/:file' }],
    }
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
    ]
  },
  sassOptions: {
    loadPaths: [
      path.join(__dirname, 'node_modules'),
      path.join(__dirname, 'node_modules/bootstrap/scss'),
    ],
    silenceDeprecations: [
      'legacy-js-api',
      'import',
      'global-builtin',
      'color-functions',
      'if-function',
    ],
  },
}

export default nextConfig
