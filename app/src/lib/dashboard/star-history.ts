import "server-only";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { repositoryStars } from "@/lib/db/schema";
import { loadStarHistory } from "./stars";
import type { DashboardRepo, StarHistory } from "./types";

const pending = new Map<string, Promise<{ data: StarHistory; stale: boolean }>>();
const privateCache = new Map<string, { data?: StarHistory; until: number; error?: Error }>();
const publicCache = new Map<string, StarHistory>();
const TTL = 6 * 60 * 60 * 1000;

export async function getRepositoryStars(owner: string, repo: DashboardRepo) {
    const key = `${repo.private ? "private" : "public"}:${owner}/${repo.name}`;
    const cached = repo.private ? undefined : publicCache.get(key);
    const age = cached ? Date.now() - Date.parse(cached.fetchedAt) : Infinity;
    if (cached && age < TTL && (cached.stars === repo.stars || age < 60000)) return { data: cached, stale: false };
    if (pending.has(key)) return pending.get(key)!;
    const job = repo.private ? loadPrivate(owner, repo) : loadPublic(owner, repo);
    pending.set(key, job);
    try {
        const result = await job;
        if (!repo.private && !result.stale) publicCache.set(key, result.data);
        return result;
    } finally { pending.delete(key); }
}

async function loadPrivate(owner: string, repo: DashboardRepo) {
    const key = `${owner}/${repo.name}`;
    const cached = privateCache.get(key);
    if (cached && Date.now() < cached.until) {
        if (cached.error) throw cached.error;
        return { data: cached.data!, stale: false };
    }
    try {
        const data = await loadStarHistory(owner, repo.name, repo.stars);
        privateCache.set(key, { data, until: Date.now() + 60000 });
        return { data, stale: false };
    } catch (error) {
        privateCache.set(key, { error: error as Error, until: Math.max(Date.now() + 60000, (error as { retryAt?: number }).retryAt ?? 0) });
        throw error;
    }
}

async function loadPublic(owner: string, repo: DashboardRepo) {
    const repository = `${owner}/${repo.name}`;
    let [row] = await db.select().from(repositoryStars).where(eq(repositoryStars.repository, repository));
    if (!row) {
        await db.insert(repositoryStars).values({ repository }).onConflictDoNothing();
        [row] = await db.select().from(repositoryStars).where(eq(repositoryStars.repository, repository));
    }
    const age = Date.now() - row.fetchedAt.getTime();
    if (row.payload && age < TTL && (row.payload.stars === repo.stars || age < 60000)) return { data: row.payload, stale: false };
    const now = new Date();
    const claimed = await db.update(repositoryStars).set({ refreshingUntil: new Date(now.getTime() + 90000) })
        .where(and(eq(repositoryStars.repository, repository), or(isNull(repositoryStars.refreshingUntil), lt(repositoryStars.refreshingUntil, now))))
        .returning({ repository: repositoryStars.repository });
    if (!claimed.length) {
        if (row.payload) return { data: row.payload, stale: true };
        throw new Error("Star history is loading or waiting for GitHub. Try again shortly.");
    }
    try {
        const data = await loadStarHistory(owner, repo.name, repo.stars);
        await db.update(repositoryStars).set({ payload: data, fetchedAt: new Date(data.fetchedAt), refreshingUntil: null }).where(eq(repositoryStars.repository, repository));
        return { data, stale: false };
    } catch (error) {
        await db.update(repositoryStars).set({ refreshingUntil: new Date(Math.max(Date.now() + 60000, (error as { retryAt?: number }).retryAt ?? 0)) }).where(eq(repositoryStars.repository, repository));
        if (row.payload) return { data: row.payload, stale: true };
        throw error;
    }
}
