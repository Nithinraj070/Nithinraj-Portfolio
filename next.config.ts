import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  basePath: "/Nithinraj-Portfolio",
  assetPrefix: "/Nithinraj-Portfolio/",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  devIndicators: false,
};
export default config;
