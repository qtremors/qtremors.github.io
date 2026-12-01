import type { NextRequest } from "next/server";

export function validateCsrf(request: NextRequest): { valid: boolean; error?: string } {
    if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return { valid: true };
    const source = request.headers.get("origin") || request.headers.get("referer");
    if (!source) return { valid: false, error: "Missing origin or referer header" };
    const allowed = [request.nextUrl.origin, process.env.NEXT_PUBLIC_URL, process.env.NEXT_PUBLIC_SITE_URL,
        // NextURL normalizes loopback IPs to localhost. Preserve the actual
        // request authority too, including its port and protocol.
        request.headers.get("host") && `${request.nextUrl.protocol}//${request.headers.get("host")}`,
        process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
        process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`];
    try {
        const origin = new URL(source);
        if (!["http:", "https:"].includes(origin.protocol)) return { valid: false, error: "Invalid origin" };
        const valid = allowed.some((value) => {
            try { return !!value && new URL(value).origin === origin.origin; } catch { return false; }
        });
        return valid ? { valid: true } : { valid: false, error: "Invalid origin" };
    } catch { return { valid: false, error: "Invalid origin" }; }
}
