import { loadPublicContributions } from "./contributions";
import { loadRepositoryActivity, loadDiscussions } from "./repository-activity";
import { nextPage } from "./pagination";
import { conditionalGitHubGet } from "./conditional";
export { nextPage } from "./pagination";
import type { DashboardData, DashboardRepo, DashboardRelease, DashboardItem } from "./types";

const API = "https://api.github.com";
export const PUBLIC_CACHE_TTL = 15 * 60 * 1000;
interface ApiRepo {
    id: number; name: string; description: string | null; language: string | null; topics?: string[];
    private: boolean; fork: boolean; archived: boolean; created_at: string; pushed_at: string; has_discussions?: boolean;
    stargazers_count: number; forks_count: number; open_issues_count: number; size: number;
}
interface ApiRelease {
    id: number; tag_name: string; name: string | null; published_at: string; created_at: string;
    draft: boolean; prerelease: boolean; assets: Array<{ name: string; download_count: number; size: number; browser_download_url: string }>;
}
interface ApiIssue {
    id: number; number: number; title: string; pull_request?: unknown; updated_at: string; created_at?: string;
    user: { login: string } | null; comments: number; labels: Array<string | { name: string }>;
}
export async function loadGitHubDashboard(options: {
    username: string; token: string; signal: AbortSignal; onProgress: (data: DashboardData) => void; publicOnly?: boolean; previous?: DashboardData | null;
}): Promise<DashboardData> {
    const { username, token, signal, onProgress } = options;
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(username)) throw new Error("Enter a valid GitHub username or organization.");
    let remaining: number | null = null;
    let resetAt: number | null = null;
    let halted = "";
    let activityBlocked = false;
    async function request<T>(path: string, optional = false, budget?: AbortSignal): Promise<{ data: T; response: Response }> {
        if (halted || (optional && activityBlocked)) throw new Error(halted || "Activity rate limit reached.");
        const url = new URL(path, API);
        if (url.origin !== API || !url.pathname.startsWith("/")) throw new Error("Unexpected GitHub API address.");
        const timeout = AbortSignal.timeout(20_000);
        const response = await conditionalGitHubGet(url.href, {
            headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: "Bearer " + token } : {}) },
            signal: AbortSignal.any([signal, timeout, ...(budget ? [budget] : [])]), cache: "no-store", redirect: "error",
        });
        if (response.headers.has("x-ratelimit-remaining")) remaining = Number(response.headers.get("x-ratelimit-remaining"));
        if (response.headers.has("x-ratelimit-reset")) resetAt = Number(response.headers.get("x-ratelimit-reset")) * 1000;
        if (!response.ok) {
            if (optional && (response.status === 429 || (response.status === 403 && (remaining === 0 || response.headers.has("retry-after"))))) activityBlocked = true;
            if (!optional && (response.status === 429 || (response.status === 403 && (remaining === 0 || response.headers.has("retry-after"))))) halted = "GitHub rate limit reached. Showing the available results. Try again after the reset.";
            const error = new Error(halted || (response.status === 404 ? "GitHub resource unavailable (404)." : response.status === 401 ? "GitHub rejected this token." : "GitHub returned " + response.status + "."));
            Object.assign(error, { status: response.status });
            throw error;
        }
        return { data: await response.json() as T, response };
    }
    async function pages<T>(path: string) {
        const items: T[] = [];
        const visited = new Set<string>();
        while (path) {
            if (visited.has(path)) throw new Error("GitHub returned a repeated pagination link.");
            visited.add(path);
            const result = await request<T[]>(path);
            if (!Array.isArray(result.data)) throw new Error("Unexpected GitHub response.");
            items.push(...result.data);
            path = nextPage(result.response.headers.get("link")) ?? "";
        }
        return items;
    }
    const { data: account } = await request<{ login: string; name: string | null; avatar_url: string; followers: number; following?: number; type: string }>("/users/" + encodeURIComponent(username));
    let endpoint = "/users/" + encodeURIComponent(account.login) + "/repos?type=owner&per_page=100&sort=pushed";
    if (account.type === "Organization") endpoint = "/orgs/" + encodeURIComponent(account.login) + "/repos?type=all&per_page=100&sort=pushed";
    else if (token && !options.publicOnly) {
        const { data: viewer } = await request<{ login: string }>("/user");
        if (viewer.login.toLowerCase() !== account.login.toLowerCase()) throw new Error("For a personal account, use that account's own token to include private repositories.");
        endpoint = "/user/repos?affiliation=owner&visibility=all&per_page=100&sort=pushed";
    }
    const raw = await pages<ApiRepo>(endpoint);
    const repos: DashboardRepo[] = [...new Map(raw.filter((repo) => !options.publicOnly || !repo.private).map((repo) => [repo.id, repo])).values()].map((repo) => ({
        id: repo.id, name: repo.name, description: repo.description ?? "", url: "https://github.com/" + encodeURIComponent(account.login) + "/" + encodeURIComponent(repo.name),
        language: repo.language ?? "", topics: repo.topics ?? [], private: repo.private, fork: repo.fork, archived: repo.archived,
        createdAt: repo.created_at, pushedAt: repo.pushed_at, stars: repo.stargazers_count, forks: repo.forks_count, size: repo.size,
        issues: repo.open_issues_count === 0 ? 0 : null, prs: repo.open_issues_count === 0 ? 0 : null,
        downloads: null, latestDownloads: null, releaseCount: null, latest: null, errors: [],
    }));
    const data: DashboardData = { login: account.login, name: account.name ?? account.login, avatar: account.avatar_url, url: "https://github.com/" + encodeURIComponent(account.login), followers: account.followers ?? 0, following: account.following, repos, releases: [], openItems: [], contributions: null, fetchedAt: new Date().toISOString(), completed: 0, listComplete: true, authenticated: !!token && !options.publicOnly, errors: [], remaining, resetAt };
    const report = () => { data.remaining = remaining; data.resetAt = resetAt; onProgress({ ...data, repos: [...repos], releases: [...data.releases], errors: [...data.errors] }); };
    const contributions = loadPublicContributions(account.login, signal).catch(() => null);
    report();
    // Two workers bound GitHub traffic and update the interface as each repo completes.
    let index = 0;
    async function worker() {
        while (index < repos.length && !halted && !signal.aborted) {
            const repo = repos[index++];
            const original = raw.find((item) => item.id === repo.id)!;
            const base = "/repos/" + encodeURIComponent(account.login) + "/" + encodeURIComponent(repo.name);
            if (original.open_issues_count > 0) {
                try {
                    const items = await pages<ApiIssue>(base + "/issues?state=open&per_page=100&sort=updated&direction=desc");
                    const normalized: DashboardItem[] = [...new Map(items.map((item) => [item.id, item])).values()].map((item) => ({
                        id: item.id, repo: repo.name, number: item.number, title: item.title,
                        kind: item.pull_request ? "pr" : "issue",
                        url: repo.url + (item.pull_request ? "/pull/" : "/issues/") + item.number,
                        author: item.user?.login ?? "ghost", updatedAt: item.updated_at, createdAt: item.created_at, comments: item.comments,
                        labels: item.labels.map((label) => typeof label === "string" ? label : label.name),
                    }));
                    repo.prs = normalized.filter((item) => item.kind === "pr").length;
                    repo.issues = normalized.length - repo.prs;
                    data.openItems!.push(...normalized);
                } catch { repo.errors.push("Open issues / PRs unavailable"); }
            }
            try {
                const releases = (await pages<ApiRelease>(base + "/releases?per_page=100")).filter((release) => !release.draft);
                const normalized: DashboardRelease[] = releases.map((release) => ({
                    id: release.id, repo: repo.name, tag: release.tag_name, name: release.name || release.tag_name,
                    url: repo.url + "/releases/tag/" + encodeURIComponent(release.tag_name),
                    publishedAt: release.published_at || release.created_at, prerelease: release.prerelease,
                    downloads: release.assets.reduce((sum, asset) => sum + asset.download_count, 0),
                    assets: release.assets.map((asset) => ({ name: asset.name, downloads: asset.download_count, size: asset.size, url: asset.browser_download_url })),
                }));
                repo.downloads = normalized.reduce((sum, release) => sum + release.downloads, 0);
                repo.releaseCount = normalized.length;
                data.releases.push(...normalized);
                repo.latestDownloads = normalized.length === 0 ? 0 : null;
                if (normalized.length) {
                    try {
                        const { data: latest } = await request<ApiRelease>(base + "/releases/latest");
                        repo.latest = { tag: latest.tag_name, url: repo.url + "/releases/tag/" + encodeURIComponent(latest.tag_name) };
                        repo.latestDownloads = latest.assets.reduce((sum, asset) => sum + asset.download_count, 0);
                    } catch (error) {
                        if ((error as { status?: number }).status === 404) {
                            const newest = [...normalized].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0];
                            repo.latest = { tag: newest.tag, url: newest.url };
                            repo.latestDownloads = newest.downloads;
                        }
                        else repo.errors.push("Latest stable release unavailable");
                    }
                }
            } catch { repo.errors.push("Release data unavailable"); }
            data.completed++;
            report();
        }
    }
    await Promise.all([worker(), worker()]);
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    data.recentEvents = [];
    data.activityAvailable = true;
    data.activityVersion = 2;
    const activityBudget = AbortSignal.timeout(15000);
    const previousTime = options.previous?.login.toLowerCase() === account.login.toLowerCase() && options.previous.authenticated === data.authenticated ? Date.parse(options.previous.fetchedAt) : NaN;
    const since = new Date(Number.isFinite(previousTime) ? previousTime - 6 * 3600000 : Date.now() - 7 * 86400000).toISOString();
    let activityIndex = 0;
    async function activityWorker() {
        while (activityIndex < repos.length && !activityBudget.aborted && !signal.aborted && !activityBlocked) {
            const repo = repos[activityIndex++];
            const result = await loadRepositoryActivity(repo, account.login, since, <T>(path: string) => request<T>(path, true, activityBudget));
            data.recentEvents!.push(...result.events);
            if (!result.available) data.activityAvailable = false;
            if (raw.find((item) => item.id === repo.id)?.has_discussions) {
                try {
                    if (!token) throw new Error("Discussions require a token.");
                    data.recentEvents!.push(...await loadDiscussions(repo, account.login, token, AbortSignal.any([signal, activityBudget])));
                } catch { data.activityAvailable = false; }
            }
        }
    }
    await Promise.all([activityWorker(), activityWorker()]);
    if (activityIndex < repos.length) data.activityAvailable = false;
    if (halted) data.errors.push(halted);
    data.contributions = await contributions;
    data.fetchedAt = new Date().toISOString();
    report();
    return data;
}
