import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { repositoryDaily, repositoryTraffic, type RepositoryDailyPayload } from "@/lib/db/schema";
import type { DashboardData } from "./types";

/**
 * Per-repository history. GitHub reports stars, forks and downloads only as "now", and keeps
 * traffic for just 14 days, so each refresh saves today's values and every run adds up to a
 * history the dashboard can chart. All writes are upserts keyed on (repository, date).
 */

const today = (fetchedAt: string) => fetchedAt.slice(0, 10);

/** Saves one row per repository for the day the data was fetched. */
export async function saveRepositoryDaily(data: DashboardData): Promise<number> {
    const date = today(data.fetchedAt);
    const rows = data.repos.map((repo) => {
        const releases: RepositoryDailyPayload["releases"] = {};
        for (const release of data.releases) {
            if (release.repo === repo.name) releases[String(release.id)] = { tag: release.tag, downloads: release.downloads };
        }
        const payload: RepositoryDailyPayload = {
            stars: repo.stars, forks: repo.forks, downloads: repo.downloads, latestDownloads: repo.latestDownloads,
            latestTag: repo.latest?.tag ?? null, releaseCount: repo.releaseCount, issues: repo.issues, prs: repo.prs, releases,
        };
        return { repository: repo.name, date, private: repo.private, payload };
    });
    if (rows.length === 0) return 0;
    await db.insert(repositoryDaily).values(rows).onConflictDoUpdate({
        target: [repositoryDaily.repository, repositoryDaily.date],
        set: { payload: sql`excluded."payload"`, private: sql`excluded."private"` },
    });
    return rows.length;
}

export interface RepositoryHistory {
    /** Per repository, one entry per saved day, oldest first. */
    daily: Record<string, Array<{ date: string } & RepositoryDailyPayload>>;
    /** Per repository, one entry per day GitHub reported traffic, oldest first. */
    traffic: Record<string, Array<{ date: string; views: number; viewUniques: number; clones: number; cloneUniques: number }>>;
}

/** Reads saved history. Private repositories are included only when asked (owner sessions). */
export async function getRepositoryHistory(includePrivate: boolean, days = 400): Promise<RepositoryHistory> {
    const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const [dailyRows, trafficRows] = await Promise.all([
        db.select().from(repositoryDaily).where(sql`${repositoryDaily.date} >= ${since}`).orderBy(repositoryDaily.date),
        db.select().from(repositoryTraffic).where(sql`${repositoryTraffic.date} >= ${since}`).orderBy(repositoryTraffic.date),
    ]);
    const privateRepos = new Set(dailyRows.filter((row) => row.private).map((row) => row.repository));
    const history: RepositoryHistory = { daily: {}, traffic: {} };
    for (const row of dailyRows) {
        if (row.private && !includePrivate) continue;
        (history.daily[row.repository] ??= []).push({ date: row.date, ...row.payload });
    }
    for (const row of trafficRows) {
        if (privateRepos.has(row.repository) && !includePrivate) continue;
        (history.traffic[row.repository] ??= []).push({
            date: row.date, views: row.views, viewUniques: row.viewUniques, clones: row.clones, cloneUniques: row.cloneUniques,
        });
    }
    return history;
}

interface TrafficDay { timestamp: string; count: number; uniques: number }
interface TrafficResponse { views?: TrafficDay[]; clones?: TrafficDay[] }

export type TrafficStatus = "saved" | "unavailable" | "skipped";

/**
 * Saves the last 14 days of views and clones for each repository. Needs a token with
 * "Administration: read"; without it GitHub answers 403 and traffic is reported unavailable.
 */
export async function saveRepositoryTraffic(login: string, repositories: string[], token: string, signal?: AbortSignal): Promise<TrafficStatus> {
    if (!token || repositories.length === 0) return "skipped";
    const get = async (repo: string, kind: "views" | "clones"): Promise<TrafficDay[] | null> => {
        const response = await fetch(`https://api.github.com/repos/${encodeURIComponent(login)}/${encodeURIComponent(repo)}/traffic/${kind}`, {
            headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28" },
            signal,
        });
        if (response.status === 403 || response.status === 404) return null;
        if (!response.ok) throw new Error(`GitHub traffic ${response.status}`);
        const body = (await response.json()) as TrafficResponse;
        return body[kind] ?? [];
    };

    let saved = false;
    for (const repo of repositories) {
        const [views, clones] = await Promise.all([get(repo, "views"), get(repo, "clones")]);
        if (views === null || clones === null) continue;
        const days = new Map<string, { views: number; viewUniques: number; clones: number; cloneUniques: number }>();
        const day = (timestamp: string) => {
            const key = timestamp.slice(0, 10);
            if (!days.has(key)) days.set(key, { views: 0, viewUniques: 0, clones: 0, cloneUniques: 0 });
            return days.get(key)!;
        };
        for (const v of views) Object.assign(day(v.timestamp), { views: v.count, viewUniques: v.uniques });
        for (const c of clones) Object.assign(day(c.timestamp), { clones: c.count, cloneUniques: c.uniques });
        if (days.size === 0) { saved = true; continue; }
        await db.insert(repositoryTraffic)
            .values([...days].map(([date, value]) => ({ repository: repo, date, ...value })))
            .onConflictDoUpdate({
                target: [repositoryTraffic.repository, repositoryTraffic.date],
                set: {
                    views: sql`excluded."views"`, viewUniques: sql`excluded."viewUniques"`,
                    clones: sql`excluded."clones"`, cloneUniques: sql`excluded."cloneUniques"`,
                },
            });
        saved = true;
    }
    return saved ? "saved" : "unavailable";
}
