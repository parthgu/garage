import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // No Cache Components: nothing here is cached or streamed. Every page is plain static
  // HTML, and unknown car slugs are a build-time 404 (`dynamicParams = false`) instead of
  // a request-time render - so the site stays deployable with no server.
  // A model's address carries a hash of its contents (see src/cars/models.ts), so the browser can
  // keep it for good: coming back to the site downloads no car twice, and asks about none.
  headers: async () => [
    {
      source: "/models/:path*",
      has: [{ type: "query", key: "v" }],
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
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
