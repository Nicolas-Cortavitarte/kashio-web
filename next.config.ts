import type { NextConfig } from "next";

function getApiOrigin(): string {
  const rawOrigin = process.env.API_ORIGIN?.trim() || "http://localhost:3000";
  const normalized = rawOrigin.replace(/\/+$/, "");

  if (!normalized.startsWith("http://") && !normalized.startsWith("https://")) {
    throw new Error(
      `Invalid API_ORIGIN "${rawOrigin}". It must start with http:// or https://.`
    );
  }

  return normalized;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    const apiOrigin = getApiOrigin();

    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
