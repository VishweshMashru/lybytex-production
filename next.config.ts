import type { NextConfig } from "next";

const nextConfig = {
  devIndicators: false,
  turbopack: false,
  experimental: {
    turbo: {
      memoryLimit: 2048, // MB
    }
  }
};

export default nextConfig;

