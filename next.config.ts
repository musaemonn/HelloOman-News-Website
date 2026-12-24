import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    minimumCacheTTL: 2678400,
    maximumDiskCacheSize: 500_000_000, // resized photos are kept across updates, see docker-compose.yml
    localPatterns: [{ pathname: "/media/news/**", search: "" }, { pathname: "/images/**", search: "" }, { pathname: "/backup-images/**", search: "" }, { pathname: "/icons/**", search: "" }, { pathname: "/_next/static/**", search: "" }],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "helloomanbangla.com",
      },
      {
        protocol: "https",
        hostname: "helloprobash.com",
      },
    ],
  },
  // Cloudflare may keep the home page for 30 s, then serve it for 30 s more while it fetches a new one.
  // Only Cloudflare reads this header; browsers still ask every time. The matching Cache Rule is in README.md.
  async headers() {
    return [
      {
        source: "/",
        missing: [{ type: "header", key: "rsc" }],
        headers: [{ key: "Cloudflare-CDN-Cache-Control", value: "public, max-age=30, stale-while-revalidate=30" }],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://46.225.103.236:8000/api/:path*',
      },
    ]
  },
};

export default nextConfig;
