import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    allowedDevOrigins: ["127.0.0.1"],
    experimental: { cpus: 2 },
    turbopack: { resolveAlias: { "@tsparticles/react": "./src/components/NexusParticles.tsx" } },
    async redirects() {
        return [
            { source: "/stats", destination: "/dashboard", permanent: true },
            { source: "/news", destination: "/dashboard#activity", permanent: true },
            // The static site's version history and 404 pages under /system are gone.
            { source: "/system/:path*", destination: "/", permanent: true },
            ...["/resume", "/about", "/notes", "/colophon", "/index.html"].map((source) => ({ source, destination: "/", permanent: true })),
            // The JS-free TUI was folded into the interactive terminal.
            ...["/tui", "/tui.html"].map((source) => ({ source, destination: "/terminal", permanent: true })),
            { source: "/projects", destination: "/#portfolio", permanent: false },
        ];
    },
    async headers() {
        return [{ source: "/:path*", headers: [
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "X-Frame-Options", value: "DENY" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
            { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
            { key: "Content-Security-Policy", value: [
                "default-src 'self'", `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
                "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://img.shields.io", "font-src 'self'",
                "media-src 'self' blob:", "connect-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'",
            ].join("; ") },
        ] }];
    },
};
export default nextConfig;
