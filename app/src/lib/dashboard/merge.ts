import type { DashboardData } from "./types";

/** Retain only failed fields, never repositories removed from the latest listing. */
export function mergeDashboard(previous: DashboardData | null | undefined, next: DashboardData): DashboardData {
    if (!previous || previous.login.toLowerCase() !== next.login.toLowerCase() || previous.authenticated !== next.authenticated) return next;
    const old = new Map(previous.repos.map((repo) => [repo.id, repo]));
    const failedReleases = new Set(next.repos.filter((repo) => repo.releaseCount === null).map((repo) => repo.name));
    const failedIssues = new Set(next.repos.filter((repo) => repo.issues === null || repo.prs === null).map((repo) => repo.name));
    return {
        ...next,
        contributions: next.contributions ?? previous.contributions,
        repos: next.repos.map((repo) => {
            const before = old.get(repo.id);
            if (!before) return repo;
            return { ...repo, downloads: repo.downloads ?? before.downloads, releaseCount: repo.releaseCount ?? before.releaseCount,
                latestDownloads: repo.latestDownloads ?? before.latestDownloads,
                latest: repo.latestDownloads === null ? before.latest : repo.latest,
                issues: repo.issues ?? before.issues, prs: repo.prs ?? before.prs };
        }),
        releases: [...next.releases, ...previous.releases.filter((release) => failedReleases.has(release.repo))],
        openItems: [...(next.openItems ?? []), ...(previous.openItems ?? []).filter((item) => failedIssues.has(item.repo))],
    };
}
