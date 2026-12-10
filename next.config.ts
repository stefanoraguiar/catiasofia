import type { NextConfig } from "next"

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.stripe.com",
  "frame-src https://*.stripe.com https://checkout.stripe.com https://www.youtube-nocookie.com",
  "form-action 'self' https: https://checkout.stripe.com https://*.stripe.com",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
].join("; ")

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  outputFileTracingIncludes: {
    "/": ["./content/events/**/*"],
    "/eventos": ["./content/events/**/*"],
    "/eventos/[slug]": ["./content/events/**/*"],
    "/eventos/[slug]/opengraph-image": ["./content/events/**/*"],
    "/sitemap.xml": ["./content/events/**/*"],
    "/admin": ["./content/events/**/*"],
    "/admin/eventos/[slug]": ["./content/events/**/*"],
    "/admin/eventos/[slug]/prever": ["./content/events/**/*"],
    "/admin/eventos/[slug]/participantes": ["./content/events/**/*"],
    "/checkout/sucesso": ["./content/events/**/*"],
    "/api/eventos/[slug]/lugares": ["./content/events/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ]
  },
}

export default nextConfig
