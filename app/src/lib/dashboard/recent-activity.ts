import type { DashboardData, DashboardRecentEvent, DashboardRepo } from "./types";

interface Thread { number: number; title: string; pull_request?: unknown }
export interface GitHubActivity {
    id: string; type: string; public: boolean; created_at: string;
    repo: { id: number; name: string }; actor: { login: string };
    payload: {
        action?: string; number?: number; issue?: Thread; pull_request?: Thread;
        comment?: { id: number; html_url: string }; review?: { id: number; html_url: string };
        release?: { id: number; tag_name: string; html_url: string };
        discussion?: { number: number; title: string; html_url: string };
    };
}

function githubLink(value: string | undefined, repo: DashboardRepo, fallback = repo.url) {
    try {
        const url = new URL(value || fallback);
        if (url.origin === "https://github.com" && !url.username && !url.password && (url.pathname.toLowerCase() === new URL(repo.url).pathname.toLowerCase() || url.pathname.toLowerCase().startsWith(new URL(repo.url).pathname.toLowerCase() + "/"))) return url.href;
    } catch { /* Use the known repository URL for malformed event links. */ }
    return fallback;
}

export function normalizeActivity(events: GitHubActivity[], login: string, repos: DashboardRepo[], publicOnly: boolean): DashboardRecentEvent[] {
    const known = new Map(repos.filter((repo) => !publicOnly || !repo.private).map((repo) => [repo.id, repo]));
    return events.flatMap((event): DashboardRecentEvent[] => {
        const repo = known.get(event.repo?.id);
        if (!repo || (publicOnly && event.public !== true) || event.repo.name.toLowerCase() !== `${login}/${repo.name}`.toLowerCase() || !Number.isFinite(Date.parse(event.created_at))) return [];
        const payload = event.payload;
        if (!payload || !event.id) return [];
        const base = { repoId: repo.id, repo: repo.name, occurredAt: event.created_at, source: "github" as const };
        if (event.type === "WatchEvent" && payload.action === "started") return [{ ...base, id: `star:${repo.id}:${event.id}`, kind: "stars", title: "Repository starred", detail: event.actor?.login || "A GitHub user", url: repo.url + "/stargazers" }];
        const thread = payload.issue ?? payload.pull_request;
        const isPr = !!payload.pull_request || !!payload.issue?.pull_request;
        const threadNumber = thread?.number ?? payload.number;
        const threadUrl = Number.isSafeInteger(threadNumber) ? `${repo.url}/${isPr ? "pull" : "issues"}/${threadNumber}` : repo.url;
        if ((event.type === "IssuesEvent" || event.type === "PullRequestEvent") && payload.action === "opened" && thread && Number.isSafeInteger(threadNumber)) return [{ ...base, id: `opened:${repo.id}:${threadNumber}`, kind: isPr ? "pr" : "issue", title: `${isPr ? "PR" : "Issue"} #${threadNumber} opened`, detail: thread.title, url: threadUrl, thread: threadNumber }];
        if ((event.type === "IssueCommentEvent" || event.type === "PullRequestReviewCommentEvent") && payload.action === "created" && payload.comment && Number.isSafeInteger(threadNumber)) return [{ ...base, id: `comment:${repo.id}:${payload.comment.id}`, kind: "comment", title: `New reply on ${isPr ? "PR" : "issue"} #${threadNumber}`, detail: [event.actor?.login, thread?.title].filter(Boolean).join(" · "), url: githubLink(payload.comment.html_url, repo, threadUrl), thread: threadNumber, commentType: event.type === "IssueCommentEvent" ? "thread" : "review" }];
        if (event.type === "PullRequestReviewEvent" && payload.action === "created" && payload.review && Number.isSafeInteger(threadNumber)) return [{ ...base, id: `review:${repo.id}:${payload.review.id}`, kind: "comment", title: `New review on PR #${threadNumber}`, detail: [event.actor?.login, thread?.title].filter(Boolean).join(" · "), url: githubLink(payload.review.html_url, repo, threadUrl), thread: threadNumber, commentType: "review" }];
        if (event.type === "ReleaseEvent" && payload.action === "published" && payload.release) return [{ ...base, id: `release:${repo.id}:${payload.release.id}`, kind: "release", title: "Release published", detail: payload.release.tag_name, url: githubLink(payload.release.html_url, repo, repo.url + "/releases") }];
        if (event.type === "DiscussionEvent" && payload.action === "created" && payload.discussion) return [{ ...base, id: `discussion:${repo.id}:${payload.discussion.number}`, kind: "discussion", title: `Discussion #${payload.discussion.number} opened`, detail: payload.discussion.title, url: githubLink(payload.discussion.html_url, repo, repo.url + "/discussions"), thread: payload.discussion.number }];
        return [];
    });
}

export function buildRecentActivity(previous: DashboardData | null | undefined, next: DashboardData): DashboardRecentEvent[] {
    // Owner-only results must never seed public history, even accidentally.
    const compatible = previous?.login.toLowerCase() === next.login.toLowerCase() && previous.authenticated === next.authenticated;
    const old = compatible ? previous : undefined;
    const known = new Map(next.repos.filter((repo) => next.authenticated || !repo.private).map((repo) => [repo.id, repo]));
    const byName = new Map([...known.values()].map((repo) => [repo.name, repo]));
    const events = new Map<string, DashboardRecentEvent>();
    const add = (event: DashboardRecentEvent) => { if (known.has(event.repoId) && Number.isFinite(Date.parse(event.occurredAt))) events.set(event.id, event); };
    for (const event of old?.recentEvents ?? []) add(event);
    for (const event of next.recentEvents ?? []) add(event);
    for (const release of next.releases) {
        const repo = byName.get(release.repo);
        if (repo) add({ id: `release:${repo.id}:${release.id}`, repoId: repo.id, repo: repo.name, kind: "release", title: "Release published", detail: release.tag, url: release.url, occurredAt: release.publishedAt, source: "github" });
    }
    for (const item of next.openItems ?? []) {
        const repo = byName.get(item.repo);
        if (repo && item.createdAt) add({ id: `opened:${repo.id}:${item.number}`, repoId: repo.id, repo: repo.name, kind: item.kind, title: `${item.kind === "pr" ? "PR" : "Issue"} #${item.number} opened`, detail: item.title, url: item.url, occurredAt: item.createdAt, source: "github", thread: item.number });
    }
    if (old && Date.parse(next.fetchedAt) > Date.parse(old.fetchedAt)) {
        const oldRepos = new Map(old.repos.map((repo) => [repo.id, repo]));
        const oldReleases = new Map(old.releases.map((release) => [release.id, release]));
        const oldItems = new Map((old.openItems ?? []).map((item) => [item.id, item]));
        const observed = (repo: DashboardRepo, kind: DashboardRecentEvent["kind"], key: string, title: string, detail: string, url: string, amount: number, thread?: number) => add({ id: `observed:${next.fetchedAt}:${repo.id}:${key}`, repoId: repo.id, repo: repo.name, kind, title, detail, url, amount, thread, commentType: kind === "comment" ? "thread" : undefined, since: old.fetchedAt, occurredAt: next.fetchedAt, source: "observed" });
        for (const repo of known.values()) {
            const before = oldRepos.get(repo.id);
            if (before && repo.stars > before.stars) {
                const count = repo.stars - before.stars;
                const actual = [...events.values()].filter((event) => event.repoId === repo.id && event.kind === "stars" && event.source === "github" && Date.parse(event.occurredAt) > Date.parse(old.fetchedAt) && Date.parse(event.occurredAt) <= Date.parse(next.fetchedAt));
                if (actual.length < count) observed(repo, "stars", "stars", `Stars increased by ${count.toLocaleString()}`, `${before.stars.toLocaleString()} → ${repo.stars.toLocaleString()} stars`, repo.url + "/stargazers", count);
            }
        }
        for (const release of next.releases) {
            const before = oldReleases.get(release.id);
            const repo = byName.get(release.repo);
            if (repo && before?.repo === release.repo && release.downloads > before.downloads) {
                const count = release.downloads - before.downloads;
                observed(repo, "downloads", `downloads:${release.id}`, `+${count.toLocaleString()} release ${count === 1 ? "download" : "downloads"}`, `${release.tag} · ${release.downloads.toLocaleString()} total`, release.url, count);
            }
        }
        for (const item of next.openItems ?? []) {
            const before = oldItems.get(item.id);
            const repo = byName.get(item.repo);
            if (!repo || !before || item.comments <= before.comments) continue;
            const count = item.comments - before.comments;
            const actual = [...events.values()].filter((event) => event.repoId === repo.id && event.kind === "comment" && event.commentType === "thread" && event.thread === item.number && event.source === "github" && Date.parse(event.occurredAt) > Date.parse(old.fetchedAt) && Date.parse(event.occurredAt) <= Date.parse(next.fetchedAt));
            if (actual.length < count) observed(repo, "comment", `comments:${item.id}`, `${count} new ${count === 1 ? "reply" : "replies"} on ${item.kind === "pr" ? "PR" : "issue"} #${item.number}`, item.title, item.url, count, item.number);
        }
    }
    const all = [...events.values()];
    // A delayed GitHub event must not duplicate an already recorded count change.
    return all.filter((event) => event.source !== "github" || !all.some((observed) => observed.source === "observed" && observed.repoId === event.repoId && observed.kind === event.kind && observed.thread === event.thread && observed.commentType === event.commentType && observed.since && Date.parse(event.occurredAt) > Date.parse(observed.since) && Date.parse(event.occurredAt) <= Date.parse(observed.occurredAt)))
        .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || a.id.localeCompare(b.id)).slice(0, 100);
}
