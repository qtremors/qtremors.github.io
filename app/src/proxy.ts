import { NextRequest, NextResponse } from "next/server";

const attempts = new Map<string, { count: number; until: number }>();
export function proxy(request: NextRequest) {
    if (request.method !== "POST" || request.nextUrl.pathname !== "/api/auth") return NextResponse.next();
    const now = Date.now();
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const entry = attempts.get(key) ?? { count: 0, until: now + 900000 };
    if (entry.count >= 10) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429, headers: { "Retry-After": String(Math.ceil((entry.until - now) / 1000)) } });
    entry.count++;
    attempts.set(key, entry);
    return NextResponse.next();
}
export const config = { matcher: "/api/auth" };
