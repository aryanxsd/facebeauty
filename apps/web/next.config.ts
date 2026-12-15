import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@routinefit/core", "@routinefit/skin", "@routinefit/db"],
  // Security headers and CSP are added in phase 3.
};

export default nextConfig;
