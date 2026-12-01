// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { filterRepositories, languageDistribution, makeSnapshot, mergeSnapshot, repositoryGrowth, summarize } from "@/lib/dashboard/analytics";
import { loadGitHubDashboard, nextPage } from "@/lib/dashboard/github-client";
import type { DashboardData, DashboardRepo } from "@/lib/dashboard/types";

const repo = (overrides: Partial<DashboardRepo> = {}): DashboardRepo => ({
    id: 1, name: "arcile", description: "Private file manager", url: "https://github.com/qtremors/arcile",
    language: "Kotlin", topics: ["android"], private: false, fork: false, archived: false,
    createdAt: "2026-01-01T00:00:00Z", pushedAt: "2026-10-01T00:00:00Z", stars: 5, forks: 2, size: 500,
    issues: 0, prs: 0, downloads: 10, latestDownloads: 10, releaseCount: 1, latest: null, errors: [], ...overrides,
});
const account = (overrides: Partial<DashboardData> = {}): DashboardData => ({
    login: "qtremors", name: "Tremors", avatar: "", url: "https://github.com/qtremors", followers: 1,
    repos: [repo()], releases: [], contributions: null, fetchedAt: "2026-10-22T00:00:00Z", completed: 1,
    listComplete: true, authenticated: false, errors: [], remaining: 50, resetAt: null, ...overrides,
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("dashboard calculations", () => {
    it("keeps unavailable metrics separate from zero", () => {
        expect(summarize([repo(), repo({ id: 2, downloads: null }), repo({ id: 3, downloads: 0 })], "downloads")).toEqual({ value: 10, known: 2, total: 3 });
    });
    it("counts primary languages of originals, excluding forks and missing languages", () => {
        expect(languageDistribution([repo(), repo({ fork: true, language: "Rust" }), repo({ language: "" })])).toEqual([{ name: "Kotlin", count: 1, percent: 100 }]);
    });
    it("fills empty creation months instead of implying continuous launches", () => {
        const points = repositoryGrowth([repo(), repo({ id: 2, createdAt: "2026-03-01T00:00:00Z" })]);
        expect(points.slice(0, 3)).toEqual([{ month: "2026-01", count: 1, cumulative: 1 }, { month: "2026-02", count: 0, cumulative: 1 }, { month: "2026-03", count: 1, cumulative: 2 }]);
    });
    it("searches topics and combines language and repository filters", () => {
        expect(filterRepositories([repo(), repo({ id: 2, language: "Rust", fork: true })], "android", "Kotlin", "source")).toHaveLength(1);
        expect(filterRepositories([repo()], "not present", "", "all")).toHaveLength(0);
    });
    it("refuses snapshots for partial or authenticated loads", () => {
        expect(makeSnapshot(account({ completed: 0 }))).toBeNull();
        expect(makeSnapshot(account({ authenticated: true }))).toBeNull();
        expect(makeSnapshot(account({ repos: [repo({ private: true })] }))).toBeNull();
        expect(makeSnapshot(account({ repos: [repo({ downloads: null })] }))).toBeNull();
        expect(makeSnapshot(account({ errors: ["Partial refresh"] }))).toBeNull();
        expect(makeSnapshot(account({ repos: [repo({ errors: ["Issues unavailable"] })] }))).toBeNull();
    });
    it("uses observation time, never repository creation time, for history", () => {
        expect(makeSnapshot(account())).toEqual({ date: "2026-10-22", stars: 5, forks: 2, downloads: 10, repos: 1, releases: 1 });
    });
    it("replaces same-day observations and preserves earlier days", () => {
        const first = makeSnapshot(account())!;
        expect(mergeSnapshot([{ ...first, date: "2026-10-21" }, first], { ...first, stars: 7 })).toEqual([{ ...first, date: "2026-10-21" }, { ...first, stars: 7 }]);
    });
});

describe("GitHub ingestion", () => {
    const rawRepo = { id: 1, name: "arcile", description: "", language: "Kotlin", topics: [], private: false, fork: false, archived: false, created_at: "2026-01-01T00:00:00Z", pushed_at: "2026-10-01T00:00:00Z", stargazers_count: 3, forks_count: 1, open_issues_count: 2, size: 100 };
    const response = (data: unknown, status = 200, headers?: Record<string, string>) => new Response(JSON.stringify(data), { status, headers });
    it("follows all repository and release pages and separates issues from PRs", async () => {
        const fetchMock = vi.fn(async (url: string) => {
            const parsed = new URL(url);
            if (parsed.pathname === "/users/qtremors") return response({ login: "qtremors", name: "Tremors", type: "User" });
            if (parsed.pathname.endsWith("/repos")) return parsed.searchParams.has("page") ? response([{ ...rawRepo, id: 2, name: "diffs", open_issues_count: 0 }]) : response([rawRepo], 200, { link: '<https://api.github.com/users/qtremors/repos?page=2>; rel="next"' });
            if (parsed.pathname.endsWith("/issues")) return parsed.searchParams.has("page") ? response([{ id: 2, number: 8, title: "Review change", pull_request: {}, user: { login: "contributor" }, updated_at: "2026-10-02", comments: 1, labels: ["enhancement"] }]) : response([{ id: 1, number: 7, title: "Fix bug", user: { login: "reporter" }, updated_at: "2026-10-01", comments: 2, labels: [{ name: "bug" }] }], 200, { link: '<https://api.github.com/repos/qtremors/arcile/issues?state=open&per_page=100&page=2>; rel="next"' });
            if (parsed.pathname.endsWith("/events/public")) return response([]);
            if (parsed.pathname.endsWith("/releases/latest")) return response({ tag_name: "stable", assets: [{ download_count: 4 }] });
            if (parsed.pathname.endsWith("/releases")) {
                const name = parsed.pathname.split("/")[3];
                if (name === "diffs") return response([]);
                return parsed.searchParams.has("page") ? response([{ id: 2, tag_name: "v2", name: "v2", published_at: "2026-10-02", prerelease: true, assets: [{ name: "b.apk", download_count: 7, size: 10, browser_download_url: "https://github.com/qtremors/arcile/releases/download/v2/b.apk" }] }]) : response([{ id: 1, tag_name: "v1", name: "v1", published_at: "2026-10-01", prerelease: false, assets: [{ name: "a.apk", download_count: 3, size: 10, browser_download_url: "https://github.com/qtremors/arcile/releases/download/v1/a.apk" }] }], 200, { link: '<https://api.github.com/repos/qtremors/arcile/releases?page=2>; rel="next"' });
            }
            throw new Error("Unexpected URL: " + url);
        });
        vi.stubGlobal("fetch", fetchMock);
        const result = await loadGitHubDashboard({ username: "qtremors", token: "", signal: new AbortController().signal, onProgress: vi.fn() });
        expect(result.repos).toHaveLength(2);
        expect(result.repos[0]).toMatchObject({ downloads: 10, releaseCount: 2, prs: 1, issues: 1, latestDownloads: 4 });
        expect(result.repos[1]).toMatchObject({ downloads: 0, releaseCount: 0 });
        expect(result.openItems).toEqual([
            expect.objectContaining({ repo: "arcile", kind: "issue", url: "https://github.com/qtremors/arcile/issues/7", labels: ["bug"] }),
            expect.objectContaining({ repo: "arcile", kind: "pr", url: "https://github.com/qtremors/arcile/pull/8", labels: ["enhancement"] }),
        ]);
    });
    it("does not send an API token to a pagination host outside GitHub", async () => {
        const fetchMock = vi.fn(async (url: string) => {
            if (url.endsWith("/users/qtremors")) return response({ login: "qtremors", type: "User" });
            if (url.endsWith("/user")) return response({ login: "qtremors" });
            return response([rawRepo], 200, { link: '<https://other.example/collect>; rel="next"' });
        });
        vi.stubGlobal("fetch", fetchMock);
        await expect(loadGitHubDashboard({ username: "qtremors", token: "session-only-test", signal: new AbortController().signal, onProgress: vi.fn() })).rejects.toThrow("Unexpected GitHub API address");
        expect(fetchMock.mock.calls.every(([url]) => new URL(url).origin === "https://api.github.com")).toBe(true);
    });
    it("preserves unavailable release counts as null when rate limited", async () => {
        vi.stubGlobal("fetch", vi.fn(async (url: string) => {
            if (url.endsWith("/users/qtremors")) return response({ login: "qtremors", type: "User" });
            if (url.includes("/repos?")) return response([{ ...rawRepo, open_issues_count: 0 }]);
            return response({ message: "rate limit" }, 403, { "x-ratelimit-remaining": "0" });
        }));
        const result = await loadGitHubDashboard({ username: "qtremors", token: "", signal: new AbortController().signal, onProgress: vi.fn() });
        expect(result.repos[0].downloads).toBeNull();
        expect(result.errors[0]).toMatch(/rate limit/);
    });
    it("uses the newest published prerelease when no designated stable release exists", async () => {
        vi.stubGlobal("fetch", vi.fn(async (url: string) => {
            if (url.endsWith("/users/qtremors")) return response({ login: "qtremors", type: "User" });
            if (url.includes("/repos?")) return response([{ ...rawRepo, open_issues_count: 0 }]);
            if (url.includes("/releases/latest")) return response({}, 404);
            if (url.includes("/releases?")) return response([{ id: 1, tag_name: "v1-beta", published_at: "2026-10-01", prerelease: true, assets: [{ name: "test.zip", download_count: 7, size: 10, browser_download_url: "https://github.com/qtremors/arcile/releases/download/v1-beta/test.zip" }] }]);
            return response([]);
        }));
        const result = await loadGitHubDashboard({ username: "qtremors", token: "", publicOnly: true, signal: new AbortController().signal, onProgress: vi.fn() });
        expect(result.repos[0]).toMatchObject({ latestDownloads: 7, latest: { tag: "v1-beta" }, errors: [] });
    });
    it("loads authenticated public activity without letting an optional feed failure discard metrics", async () => {
        let failFeed = false;
        const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
            if (url.endsWith("/users/qtremors")) return response({ login: "qtremors", type: "User" });
            if (url.includes("/repos?")) return response([{ ...rawRepo, open_issues_count: 0 }]);
            if (url.includes("/releases?")) return response([]);
            if (url.includes("/events?")) {
                expect(new Headers(options?.headers).get("Authorization")).toBe("Bearer server-test-token");
                return failFeed ? response({}, 429) : response([{ id: "1", type: "WatchEvent", public: true, created_at: "2026-10-22T00:00:00Z", repo: { id: 1, name: "qtremors/arcile" }, actor: { login: "visitor" }, payload: { action: "started" } }]);
            }
            return response([]);
        });
        vi.stubGlobal("fetch", fetchMock);
        const load = () => loadGitHubDashboard({ username: "qtremors", token: "server-test-token", publicOnly: true, signal: new AbortController().signal, onProgress: vi.fn() });
        const first = await load();
        expect(first).toMatchObject({ activityAvailable: true, recentEvents: [expect.objectContaining({ kind: "stars", url: "https://github.com/qtremors/arcile/stargazers" })] });
        failFeed = true;
        expect(await load()).toMatchObject({ activityAvailable: false, errors: [], repos: [expect.objectContaining({ downloads: 0, errors: [] })] });
    });
    it("bounds activity pagination to three pages even when no owned-repository events appear", async () => {
        const feed = vi.fn();
        vi.stubGlobal("fetch", vi.fn(async (url: string) => {
            if (url.endsWith("/users/qtremors")) return response({ login: "qtremors", type: "User" });
            if (url.includes("/repos?")) return response([{ ...rawRepo, open_issues_count: 0 }]);
            if (url.includes("/events?")) {
                feed();
                return response([], 200, { link: `<https://api.github.com/repos/qtremors/arcile/events?per_page=100&page=${feed.mock.calls.length + 1}>; rel="next"` });
            }
            return response([]);
        }));
        const result = await loadGitHubDashboard({ username: "qtremors", token: "", publicOnly: true, signal: new AbortController().signal, onProgress: vi.fn() });
        expect(feed).toHaveBeenCalledTimes(3);
        expect(result.activityAvailable).toBe(true);
    });
    it("parses only the next pagination relation", () => {
        expect(nextPage('<https://api.github.com/a?page=2>; rel="next", <https://api.github.com/a?page=5>; rel="last"')).toBe("https://api.github.com/a?page=2");
        expect(nextPage(null)).toBeNull();
    });
});
