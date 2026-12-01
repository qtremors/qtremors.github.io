import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { terminalPreferences } from "@/lib/db/schema";
import { verifyAdminCookie } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { getPublicDashboard } from "@/lib/dashboard/server";

export async function PATCH(request: NextRequest) {
    if (!await verifyAdminCookie()) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
    if (!validateCsrf(request).valid) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
    try {
        const { id, hidden } = await request.json();
        if (!Number.isSafeInteger(id) || typeof hidden !== "boolean") return NextResponse.json({ error: "Invalid repository preference." }, { status: 400 });
        const { data } = await getPublicDashboard();
        if (!data.repos.some((repo) => repo.id === id)) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
        if (hidden) await db.insert(terminalPreferences).values({ id, hidden }).onConflictDoUpdate({ target: terminalPreferences.id, set: { hidden } });
        else await db.delete(terminalPreferences).where(eq(terminalPreferences.id, id));
        return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
    } catch { return NextResponse.json({ error: "Could not save repository visibility." }, { status: 503 }); }
}
