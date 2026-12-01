import type { DashboardData, DashboardRepo, DashboardSnapshot, NumericMetric } from "./types";

export function summarize(repos: DashboardRepo[], metric: NumericMetric) {
    const known = repos.filter((repo) => Number.isFinite(repo[metric]));
    return { value: known.reduce((sum, repo) => sum + (repo[metric] ?? 0), 0), known: known.length, total: repos.length };
}

export function languageDistribution(repos: DashboardRepo[]) {
    const counts = new Map<string, number>();
    for (const repo of repos) if (repo.language && !repo.fork) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    return [...counts].map(([name, count]) => ({ name, count, percent: total ? count / total * 100 : 0 })).sort((a, b) => b.count - a.count);
}

export function repositoryGrowth(repos: DashboardRepo[], asOf = new Date()) {
    const byMonth = new Map<string, number>();
    for (const repo of repos) {
        if (!Number.isFinite(Date.parse(repo.createdAt))) continue;
        const month = repo.createdAt.slice(0, 7);
        byMonth.set(month, (byMonth.get(month) ?? 0) + 1);
    }
    const keys = [...byMonth.keys()].sort();
    if (!keys.length) return [];
    const cursor = new Date(keys[0] + "-01T00:00:00Z");
    const end = new Date(Math.max(Date.parse(keys[keys.length - 1] + "-01T00:00:00Z"), Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), 1)));
    const points: Array<{ month: string; count: number; cumulative: number }> = [];
    let cumulative = 0;
    while (cursor <= end) {
        const month = cursor.toISOString().slice(0, 7);
        const count = byMonth.get(month) ?? 0;
        cumulative += count;
        points.push({ month, count, cumulative });
        cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return points;
}

export function makeSnapshot(data: DashboardData): DashboardSnapshot | null {
    // Partial loads and authenticated sessions must never become public history.
    if (data.authenticated || !data.listComplete || data.completed !== data.repos.length || data.errors.length || data.repos.some((repo) => repo.private || repo.errors.length)) return null;
    const downloads = summarize(data.repos, "downloads");
    const releases = summarize(data.repos, "releaseCount");
    if (downloads.known !== downloads.total || releases.known !== releases.total) return null;
    return { date: data.fetchedAt.slice(0, 10), stars: summarize(data.repos, "stars").value, forks: summarize(data.repos, "forks").value, downloads: downloads.value, repos: data.repos.length, releases: releases.value };
}

export function mergeSnapshot(history: DashboardSnapshot[], next: DashboardSnapshot) {
    return [...history.filter((item) => item.date !== next.date), next].sort((a, b) => a.date.localeCompare(b.date)).slice(-180);
}

export function filterRepositories(repos: DashboardRepo[], query: string, language: string, type: string) {
    const search = query.toLowerCase().trim();
    return repos.filter((repo) =>
        (!search || [repo.name, repo.description, ...repo.topics].join(" ").toLowerCase().includes(search)) &&
        (!language || repo.language === language) &&
        (type === "all" || (type === "source" && !repo.fork) || (type === "fork" && repo.fork) || (type === "archived" && repo.archived) || (type === "private" && repo.private)));
}
