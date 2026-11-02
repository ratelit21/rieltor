import type { NextConfig } from "next";

const staticExport = process.env.STATIC_EXPORT === "true";
const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  ...(staticExport ? { output: "export", trailingSlash: true, distDir: ".next-export" } : {}),
  images: { unoptimized: staticExport },
};

export default nextConfig;
