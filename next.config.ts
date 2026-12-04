import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents queda desactivado: OpenNext para Cloudflare aún no lo soporta
  // y el Worker se cuelga sin responder (error 1101).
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
