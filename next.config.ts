import type { NextConfig } from "next";

const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").trim();
const normalizedBasePath = rawBasePath
  ? (rawBasePath.startsWith("/") ? rawBasePath : `/${rawBasePath}`).replace(/\/+$/, "")
  : undefined;

// In local dev server ('next dev'), do not lock output to 'export' so dynamic routes work freely.
// When building ('next build' or 'npm run build'), output: 'export' generates the static HTML distribution.
const isDev = process.env.NODE_ENV === "development" || process.env.npm_lifecycle_event === "dev";

const nextConfig: NextConfig = {
  // Separate intermediate build directory so `next build` never collides with running `next dev`
  distDir: isDev ? ".next" : ".next-build",
  // Static HTML/CSS/JS export for staging and cPanel production builds
  ...(isDev ? {} : { output: "export" }),
  ...(normalizedBasePath ? { basePath: normalizedBasePath } : {}),
  trailingSlash: true,
  reactStrictMode: false,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
