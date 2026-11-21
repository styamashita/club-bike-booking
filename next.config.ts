import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // next dev が AGENTS.md を自動で作らないようにする（AI 向けのルールは CLAUDE.md に一本化）
  agentRules: false,
  images: {
    // 画像の最適化は部車の写真（public/vehicles/）だけに限る。
    // 他のパスや ? 付きの URL で、Vercel の画像最適化の枠を使われないようにするため
    localPatterns: [{ pathname: "/vehicles/**", search: "" }],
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
