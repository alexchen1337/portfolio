import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Vercel also serves production on this host; keep one indexable copy of the site.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "portfolio-two-pink-35.vercel.app" }],
        destination: "https://alexchen.sh/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
