import { NextResponse, type NextRequest } from "next/server";
import { getPrivateDashboard, getPublicDashboard } from "@/lib/dashboard/server";
import { saveRepositoryDaily, saveRepositoryTraffic } from "@/lib/dashboard/daily";

export const dynamic = "force-dynamic";
// A full refresh walks every repository and its releases; give it room on Vercel.
export const maxDuration = 300;

/**
 * Daily refresh, called by Vercel Cron (see vercel.json). Vercel sends
 * "Authorization: Bearer <CRON_SECRET>"; anything else is refused, so visitors
 * cannot trigger expensive refreshes.
 */
export async function GET(request: NextRequest) {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const report: Record<string, unknown> = {};
    const token = process.env.GITHUB_TOKEN || "";
    const login = (process.env.GITHUB_USERNAME || "qtremors").toLowerCase();

    // 1. Public data: refreshes the saved dashboard and records each public repository's day.
    const publicResult = await getPublicDashboard(true);
    report.public = { fetchedAt: publicResult.data.fetchedAt, repos: publicResult.data.repos.length, stale: publicResult.stale };

    // 2. Private repositories: history only, flagged private so only the owner sees it.
    let repositories = publicResult.data.repos.map((repo) => repo.name);
    if (token) {
        try {
            const privateResult = await getPrivateDashboard();
            const privateRepos = privateResult.data.repos.filter((repo) => repo.private);
            report.private = await saveRepositoryDaily({ ...privateResult.data, repos: privateRepos });
            repositories = privateResult.data.repos.map((repo) => repo.name);
        } catch (error) {
            report.private = `failed: ${error instanceof Error ? error.message : "unknown error"}`;
        }
    }

    // 3. Views and clones for every repository.
    try {
        report.traffic = await saveRepositoryTraffic(login, repositories, token, AbortSignal.timeout(90000));
    } catch (error) {
        report.traffic = `failed: ${error instanceof Error ? error.message : "unknown error"}`;
    }

    return NextResponse.json({ ok: true, ...report });
}
