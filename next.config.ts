import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js の設定
  // cacheComponents：ページの一部を作りおきして速く表示する
  // partialPrefetching：リンク先を、見えている部分だけ先に読みこんでおく
  cacheComponents: true,
  partialPrefetching: true,
  // Turbopack（組み立て係）で、Tailwind の CSS を読めるようにする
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
