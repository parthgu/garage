import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // No Cache Components: nothing here is cached or streamed. Every page is plain static
  // HTML, and unknown car slugs are a build-time 404 (`dynamicParams = false`) instead of
  // a request-time render - so the site stays deployable with no server.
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
