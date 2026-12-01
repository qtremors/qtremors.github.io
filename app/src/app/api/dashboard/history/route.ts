import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminCookie } from "@/lib/auth";
import { getRepositoryHistory } from "@/lib/dashboard/daily";

export const dynamic = "force-dynamic";

/** Saved per-repository history and traffic. Private repositories only for the signed-in owner. */
export async function GET(request: NextRequest) {
    const isAdmin = await verifyAdminCookie();
    const includePrivate = isAdmin && request.nextUrl.searchParams.get("private") === "1";
    try {
        const history = await getRepositoryHistory(includePrivate);
        return NextResponse.json(history, { headers: { "Cache-Control": includePrivate ? "private, no-store" : "public, max-age=600" } });
    } catch (error) {
        console.error("History load failed:", error instanceof Error ? error.message : "Unknown error");
        return NextResponse.json({ error: "Could not load history." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
}
