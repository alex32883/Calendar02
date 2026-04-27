import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure Drizzle migration SQL is present in the Vercel serverless bundle.
  outputFileTracingIncludes: {
    "/*": ["./src/db/migrations/**/*"],
  },
};

export default nextConfig;
