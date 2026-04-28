import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    ".space-z.ai",
  ],
  serverExternalPackages: [
    "@xenova/transformers",
    "onnxruntime-node",
    "z-ai-web-dev-sdk",
    "@pinecone-database/pinecone",
    "@huggingface/inference",
    "@getzep/zep-js",
  ],
};

export default nextConfig;
