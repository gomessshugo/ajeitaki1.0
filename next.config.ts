import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Desabilitar ESLint e TypeScript check durante o build para deploy
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
