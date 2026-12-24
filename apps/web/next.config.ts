import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@duys/shared"],
  serverExternalPackages: ["onnxruntime-web"],
  outputFileTracingIncludes: {
    "/api/kyc/submit": ["../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm"]
  }
};

export default nextConfig;
