import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    minimumCacheTTL: 2678400,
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
