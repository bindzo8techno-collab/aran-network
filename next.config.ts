import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-1556761175-b413da4baf72",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-1522071820081-009f0129c71c",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-1521737604893-d14cc237f11d",
      },
    ],
  },
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
