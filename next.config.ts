import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained server in .next/standalone for the Docker image (Step 45); `next dev` / `next start` are not affected
  output: "standalone",
  cacheComponents: true,
  // Enables forbidden() → shows app/forbidden.tsx when the API answers 403
  // serverActions.bodySizeLimit: work-request photos go through a Server Action (5 photos × 5 MB)
  experimental: { authInterrupts: true, serverActions: { bodySizeLimit: "25mb" } },
  partialPrefetching: true,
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
