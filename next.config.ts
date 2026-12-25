import type { NextConfig } from "next";

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Static mode (GitHub Pages) sets NEXT_PUBLIC_STATIC=1 and a base path such as
  // `/querypath`; the default local/Node build keeps API routes and SQLite.
  ...(basePath ? { basePath } : {}),
  ...(isStatic ? { output: "export" as const, images: { unoptimized: true } } : {}),
};

export default nextConfig;
