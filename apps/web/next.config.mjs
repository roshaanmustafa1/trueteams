// @ts-check
// Native ESM avoids transpiling the config on Passenger startup.
const apiProxy = process.env.API_PROXY_URL?.replace(/\/+$/, "")

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  async rewrites() {
    return apiProxy
      ? [{ source: "/api/:path*", destination: `${apiProxy}/api/:path*` }]
      : []
  },
}

export default nextConfig
