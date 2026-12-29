// @ts-check
// Native ESM avoids transpiling the config on Passenger startup.
const apiProxy = process.env.API_PROXY_URL?.replace(/\/+$/, "")

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  // Next marks prerendered pages cacheable for a year. A page kept from before
  // a deploy asks for script files that no longer exist, so every document is
  // revalidated. Hashed files under /_next keep their own immutable header.
  async headers() {
    return [
      {
        source: "/((?!_next/|api/|.*\\..*).*)",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ]
  },
  async rewrites() {
    return apiProxy
      ? [{ source: "/api/:path*", destination: `${apiProxy}/api/:path*` }]
      : []
  },
}

export default nextConfig
