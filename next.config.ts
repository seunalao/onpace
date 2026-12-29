import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // How long (in seconds) the phone may reuse a screen it already loaded.
    // Changes you make yourself clear this straight away, so this only limits
    // how old someone else's progress can look.
    staleTimes: { dynamic: 30, static: 180 },
  },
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
