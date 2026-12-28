import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La même valeur est gravée dans l'app et servie par /version.json : quand
  // elles diffèrent, une version plus récente est en ligne.
  env: { NEXT_PUBLIC_VERSION: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.APP_VERSION ?? "local" },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
      {
        source: "/version.json",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
