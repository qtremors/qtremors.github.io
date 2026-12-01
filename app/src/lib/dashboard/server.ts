import "server-only";
import { after } from "next/server";
import { and, desc, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { dashboardCache, dashboardSnapshots } from "@/lib/db/schema";
import { loadGitHubDashboard, PUBLIC_CACHE_TTL } from "./github-client";
import { makeSnapshot } from "./analytics";
import { buildRecentActivity } from "./recent-activity";
import { mergeDashboard } from "./merge";
import { saveRepositoryDaily } from "./daily";
import type { DashboardData, DashboardSnapshot } from "./types";

export interface ServerDashboard {
    data: DashboardData; history: DashboardSnapshot[]; cached: boolean; stale: boolean; refreshing?: boolean; retryAt?: number;
}
const username = (process.env.GITHUB_USERNAME || "qtremors").toLowerCase();
const pending = new Map<string, Promise<ServerDashboard>>();
let publicResult: ServerDashboard | undefined;
let privateResult: { result: ServerDashboard; until: number } | undefined;
let databaseRetryAt = 0;
function readPayload(value: unknown): DashboardData | null {
    const data = value as DashboardData | null;
    return data && data.login?.toLowerCase() === username && Array.isArray(data.repos) && !data.authenticated && !data.repos.some((repo) => repo.private) ? data : null;
}
async function historyFor() {
    const rows = await db.select({ payload: dashboardSnapshots.payload }).from(dashboardSnapshots)
        .where(eq(dashboardSnapshots.username, username)).orderBy(desc(dashboardSnapshots.date)).limit(180);
    return rows.reverse().map((row) => row.payload);
}
export async function getPublicDashboard(force = false): Promise<ServerDashboard> {
    if (publicResult && databaseRetryAt > Date.now()) return { ...publicResult, cached: true, stale: true, refreshing: false, retryAt: databaseRetryAt, data: { ...publicResult.data, errors: ["Database unavailable. Showing the last saved dashboard."] } };
    if (publicResult && !publicResult.stale && Date.now() - Date.parse(publicResult.data.fetchedAt) < (force ? 60000 : PUBLIC_CACHE_TTL)) {
        return { ...publicResult, cached: true };
    }
    const key = force ? "public-refresh" : "public-read";
    if (pending.has(key)) return pending.get(key)!;
    const job = loadPublic(force);
    pending.set(key, job);
    try {
        const result = await job;
        if (!publicResult || Date.parse(result.data.fetchedAt) >= Date.parse(publicResult.data.fetchedAt)) publicResult = result;
        databaseRetryAt = 0;
        return result;
    } catch (error) {
        if (!publicResult) throw error;
        databaseRetryAt = Date.now() + 60000;
        return { ...publicResult, cached: true, stale: true, refreshing: false, retryAt: databaseRetryAt, data: { ...publicResult.data, errors: ["Database unavailable. Showing the last saved dashboard."] } };
    } finally { pending.delete(key); }
}
async function loadPublic(force: boolean): Promise<ServerDashboard> {
    const [rows, savedHistory] = await Promise.all([
        db.select().from(dashboardCache).where(eq(dashboardCache.username, username)), historyFor(),
    ]);
    let row = rows[0];
    if (!row) {
        await db.insert(dashboardCache).values({ username }).onConflictDoNothing();
        [row] = await db.select().from(dashboardCache).where(eq(dashboardCache.username, username));
    }
    const existing = readPayload(row.payload);
    const age = existing?.contributions === undefined || existing?.openItems === undefined || existing?.recentEvents === undefined || existing?.activityVersion !== 2 ? Infinity : Date.now() - row.fetchedAt.getTime();
    const incomplete = !!existing && (existing.errors.length > 0 || existing.repos.some((repo) => repo.errors.length));
    if (existing && age < (force || incomplete ? 60000 : PUBLIC_CACHE_TTL)) return { data: existing, history: savedHistory, cached: true, stale: incomplete, refreshing: false };
    if (existing && !force) {
        if (!row.refreshingUntil || row.refreshingUntil.getTime() < Date.now()) {
            after(async () => {
                try { await getPublicDashboard(true); } catch { /* The saved dashboard remains available. */ }
            });
        }
        return { data: existing, history: savedHistory, cached: true, stale: true, refreshing: !row.refreshingUntil || row.refreshingUntil.getTime() <= Date.now() + 180000, retryAt: row.refreshingUntil?.getTime() };
    }
    const now = new Date();
    const claimed = await db.update(dashboardCache).set({ refreshingUntil: new Date(now.getTime() + 180000) })
        .where(and(eq(dashboardCache.username, username), or(isNull(dashboardCache.refreshingUntil), lt(dashboardCache.refreshingUntil, now))))
        .returning({ username: dashboardCache.username });
    if (!claimed.length) {
        if (existing) return { data: existing, history: savedHistory, cached: true, stale: true, refreshing: true };
        throw new Error("The first dashboard refresh is already running. Try again in a moment.");
    }
    let retryAt: Date | null = null;
    try {
        const loaded = await loadGitHubDashboard({
            username, token: process.env.GITHUB_TOKEN || "", publicOnly: true,
            signal: AbortSignal.timeout(150000), onProgress: () => {}, previous: existing,
        });
        if (loaded.repos.some((repo) => repo.private) || loaded.authenticated) throw new Error("Private data cannot enter the public cache.");
        const complete = loaded.completed === loaded.repos.length && !loaded.errors.length && !loaded.repos.some((repo) => repo.errors.length);
        const result = mergeDashboard(existing, loaded);
        if (!complete) retryAt = new Date(result.remaining === 0 && result.resetAt ? Math.max(Date.now() + 60000, result.resetAt) : Date.now() + 60000);
        if (!complete) result.errors = [...result.errors, "Some repository details could not refresh. Saved values are retained where available."];
        result.recentEvents = buildRecentActivity(existing, result);
        const snapshot = makeSnapshot(result);
        await db.transaction(async (tx) => {
            await tx.update(dashboardCache).set({ payload: result, fetchedAt: new Date(result.fetchedAt), updatedAt: new Date() }).where(eq(dashboardCache.username, username));
            if (snapshot) await tx.insert(dashboardSnapshots).values({ username, date: snapshot.date, payload: snapshot })
                .onConflictDoUpdate({ target: [dashboardSnapshots.username, dashboardSnapshots.date], set: { payload: snapshot } });
        });
        // Per-repository history for the charts; a failure here must not lose the refresh above.
        if (complete) {
            try { await saveRepositoryDaily(result); } catch { /* the next refresh fills the day in */ }
        }
        return { data: result, history: snapshot ? await historyFor() : savedHistory, cached: false, stale: !complete, refreshing: false, retryAt: retryAt?.getTime() };
    } catch (error) {
        retryAt = new Date(Date.now() + 60000);
        if (existing) return { data: { ...existing, errors: ["GitHub is unavailable. Showing the last saved dashboard."] }, history: savedHistory, cached: true, stale: true };
        throw error;
    } finally {
        try { await db.update(dashboardCache).set({ refreshingUntil: retryAt }).where(eq(dashboardCache.username, username)); }
        catch { /* A failed lease cleanup must not discard usable dashboard data. */ }
    }
}
export async function getPrivateDashboard(): Promise<ServerDashboard> {
    if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is not configured.");
    if (privateResult && Date.now() < privateResult.until) return { ...privateResult.result, cached: true };
    if (pending.has("private")) return pending.get("private")!;
    const job = (async () => {
        let data: DashboardData;
        try { data = mergeDashboard(privateResult?.result.data, await loadGitHubDashboard({ username, token: process.env.GITHUB_TOKEN!, signal: AbortSignal.timeout(150000), onProgress: () => {}, previous: privateResult?.result.data })); }
        catch (error) {
            if (!privateResult) throw error;
            const result = { ...privateResult.result, cached: true, stale: true, data: { ...privateResult.result.data, errors: ["GitHub unavailable. Showing the last private observation."] } };
            privateResult = { result, until: Date.now() + 60000 };
            return result;
        }
        data.recentEvents = buildRecentActivity(privateResult?.result.data, data);
        const result = { data, history: [], cached: false, stale: data.errors.length > 0 || data.repos.some((repo) => repo.errors.length) };
        privateResult = { result, until: Date.now() + 60000 };
        return result;
    })();
    pending.set("private", job);
    try { return await job; } finally { pending.delete("private"); }
}

/** Terminal startup never waits for a GitHub refresh. */
export async function getCachedPublicDashboard(): Promise<DashboardData | null> {
    if (publicResult) return publicResult.data;
    try {
        const [row] = await db.select().from(dashboardCache).where(eq(dashboardCache.username, username));
        return readPayload(row?.payload);
    } catch { return null; }
}
