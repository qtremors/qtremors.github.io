import { nextPage } from "./pagination";
import type { StarHistory } from "./types";

export async function loadStarHistory(owner: string, repo: string, stars: number): Promise<StarHistory> {
    const expected = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/stargazers/history`;
    let path: string | null = expected + "?per_page=30";
    const weeks = new Map<string, number>();
    const visited = new Set<string>();
    const signal = AbortSignal.timeout(60000);
    while (path) {
        const url = new URL(path, "https://api.github.com");
        // GitHub canonicalizes pagination links to its numeric repository ID.
        if (url.origin !== "https://api.github.com" || !(url.pathname === expected || /^\/repositories\/\d+\/stargazers\/history$/.test(url.pathname)) || visited.has(url.href)) throw new Error("Unexpected GitHub history pagination.");
        visited.add(url.href);
        const response = await fetch(url, {
            headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10", ...(process.env.GITHUB_TOKEN ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN } : {}) },
            signal, cache: "no-store", redirect: "error",
        });
        if (!response.ok) {
            const retry = Number(response.headers.get("retry-after")) * 1000;
            const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
            throw Object.assign(new Error(response.status === 403 || response.status === 429 ? "GitHub could not provide star history. Check token permissions or wait for the API limit to reset." : "GitHub star history is unavailable."), {
                retryAt: Math.max(Date.now() + 60000, Date.now() + retry, response.headers.get("x-ratelimit-remaining") === "0" ? reset : 0),
            });
        }
        const items: unknown = await response.json();
        if (!Array.isArray(items)) throw new Error("Unexpected star history response.");
        for (const item of items) {
            if (!Number.isSafeInteger(item.week) || item.week < 0 || !Number.isSafeInteger(item.total) || item.total < 0 || !Number.isFinite(new Date(item.week * 1000).getTime())) throw new Error("Invalid star history week.");
            weeks.set(new Date(item.week * 1000).toISOString(), item.total);
        }
        path = nextPage(response.headers.get("link"));
    }
    let total = 0;
    return { fetchedAt: new Date().toISOString(), stars, weeks: [...weeks].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count, total: total += count })) };
}
