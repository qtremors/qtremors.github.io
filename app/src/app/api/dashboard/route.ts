import { NextRequest, NextResponse } from "next/server";
import { getPublicDashboard, getPrivateDashboard } from "@/lib/dashboard/server";
import { verifyAdminCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function GET(request: NextRequest) {
    const isAdmin = await verifyAdminCookie();
    const privateView = request.nextUrl.searchParams.get("private") === "1";
    if (privateView && !isAdmin) return NextResponse.json({ error: "Sign in to view private repositories." }, { status: 401 });
    try {
        const result = privateView ? await getPrivateDashboard() : await getPublicDashboard(isAdmin && request.nextUrl.searchParams.get("refresh") === "1");
        return NextResponse.json({ ...result, isAdmin }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
        console.error("Dashboard refresh failed:", error instanceof Error ? error.message : "Unknown error");
        return NextResponse.json({ error: "Could not load the dashboard. Check the database and GitHub configuration, then try again." }, { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "10" } });
    }
}
