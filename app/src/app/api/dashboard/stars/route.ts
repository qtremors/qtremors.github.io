import { NextRequest, NextResponse } from "next/server";
import { verifyAdminCookie } from "@/lib/auth";
import { getPublicDashboard, getPrivateDashboard } from "@/lib/dashboard/server";
import { getRepositoryStars } from "@/lib/dashboard/star-history";

export const dynamic = "force-dynamic";
export const maxDuration = 90;
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
    const name = request.nextUrl.searchParams.get("repo") || "";
    if (!/^[\w.-]{1,100}$/.test(name)) return NextResponse.json({ error: "Select a valid repository." }, { status: 400, headers });
    const privateView = request.nextUrl.searchParams.get("private") === "1";
    if (privateView && !await verifyAdminCookie()) return NextResponse.json({ error: "Sign in to view private repositories." }, { status: 401, headers });
    try {
        const { data } = privateView ? await getPrivateDashboard() : await getPublicDashboard();
        const repo = data.repos.find((item) => item.name === name && (privateView || !item.private));
        if (!repo) return NextResponse.json({ error: "Repository not found in this dashboard." }, { status: 404, headers });
        return NextResponse.json(await getRepositoryStars(data.login, repo), { headers });
    } catch (error) {
        const message = error instanceof Error && /^(GitHub |Star history )/.test(error.message) ? error.message : "Could not load star history. Try again shortly.";
        return NextResponse.json({ error: message }, { status: 503, headers: { ...headers, "Retry-After": "60" } });
    }
}
