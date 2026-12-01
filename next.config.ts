import type { NextConfig } from "next";
import { networkInterfaces } from "os";

// In development, let this Mac's own LAN addresses load the dev scripts (for phone testing on
// the same Wi-Fi). Production ignores this setting.
const lanIps = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === "IPv4" && !n.internal).map((n) => n!.address);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  allowedDevOrigins: lanIps,
  images: { qualities: [75, 100] },
  // Merch print files: resvg is a native module, and the fonts and logo must ship with the functions.
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: {
    "/api/merch/**": ["./public/merch/fonts/**", "./public/assets/img/mark.svg"],
    "/merch/**": ["./public/merch/fonts/**", "./public/assets/img/mark.svg"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          // Report-only by default: it logs what a strict policy would block, without breaking anything.
          // After a week on the live site with nothing flagged in the browser console, set CSP_MODE=enforce
          // in the host's environment variables and redeploy. No code change needed.
          { key: process.env.CSP_MODE === "enforce" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", value: "default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob:; font-src 'self' data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.stripe.com; frame-src https://js.stripe.com https://hooks.stripe.com https://hcb.hackclub.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/terminal", destination: "/", permanent: true },
      { source: "/gui-next", destination: "/gui", permanent: true },
    ];
  },
};

export default nextConfig;
