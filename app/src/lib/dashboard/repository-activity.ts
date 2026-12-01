import { normalizeActivity, type GitHubActivity } from "./recent-activity";
import { nextPage } from "./pagination";
import type { DashboardRecentEvent, DashboardRepo } from "./types";

type Get = <T>(path: string) => Promise<{ data: T; response: Response }>;
interface Comment { id: number; html_url: string; created_at: string; user: { login: string } | null }
interface DiscussionComment { id: string; url: string; createdAt: string; author: { login: string } | null; replies?: { nodes: DiscussionComment[] } }
export interface Discussion { id: string; number: number; title: string; url: string; createdAt: string; comments: { nodes: DiscussionComment[] } }

export function discussionActivity(repo: DashboardRepo, discussions: Discussion[]): DashboardRecentEvent[] {
    const events: DashboardRecentEvent[] = [];
    for (const discussion of discussions) {
        const base = { repoId: repo.id, repo: repo.name, source: "github" as const, thread: discussion.number };
        const safe = (value: string) => {
            try { const url = new URL(value); return url.origin === "https://github.com" && !url.username && !url.password && url.pathname.startsWith(new URL(repo.url).pathname + "/discussions/") ? url.href : repo.url + "/discussions"; }
            catch { return repo.url + "/discussions"; }
        };
        events.push({ ...base, id: `discussion:${repo.id}:${discussion.number}`, kind: "discussion", title: `Discussion #${discussion.number} opened`, detail: discussion.title, url: safe(discussion.url), occurredAt: discussion.createdAt });
        for (const comment of discussion.comments.nodes.flatMap((item) => [item, ...(item.replies?.nodes ?? [])])) {
            events.push({ ...base, id: `discussion-comment:${repo.id}:${comment.id}`, kind: "comment", commentType: "discussion", title: `New reply on discussion #${discussion.number}`, detail: [comment.author?.login, discussion.title].filter(Boolean).join(" · "), url: safe(comment.url), occurredAt: comment.createdAt });
        }
    }
    return events;
}

export async function loadRepositoryActivity(repo: DashboardRepo, owner: string, since: string, get: Get): Promise<{ events: DashboardRecentEvent[]; available: boolean }> {
    const events: DashboardRecentEvent[] = [];
    let available = true;
    // Repository events cover owned repositories even when the owner does not watch them.
    const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}`;
    try {
        let path = base + "/events?per_page=100";
        for (let page = 0; path && page < 3; page++) {
            const result = await get<GitHubActivity[]>(path);
            if (!Array.isArray(result.data)) throw new Error("Invalid repository activity.");
            events.push(...normalizeActivity(result.data, owner, [repo], !repo.private));
            if (result.data.some((event) => Date.parse(event.created_at) < Date.parse(since))) break;
            path = nextPage(result.response.headers.get("link")) ?? "";
        }
    } catch { available = false; }
    // This endpoint includes comments on closed issues and merged PRs, without
    // relying on the delayed event feed. Edits are not presented as new replies.
    try {
        let path = base + `/issues/comments?per_page=100&sort=updated&direction=desc&since=${encodeURIComponent(since)}`;
        for (let page = 0; path && page < 3; page++) {
            const result = await get<Comment[]>(path);
            if (!Array.isArray(result.data)) throw new Error("Invalid repository comments.");
            for (const comment of result.data) {
                const url = new URL(comment.html_url);
                const prefix = new URL(repo.url).pathname;
                const match = url.pathname.slice(prefix.length).match(/^\/(issues|pull)\/(\d+)$/);
                if (url.origin !== "https://github.com" || !url.pathname.startsWith(prefix + "/") || !match || Date.parse(comment.created_at) < Date.parse(since)) continue;
                events.push({ id: `comment:${repo.id}:${comment.id}`, repoId: repo.id, repo: repo.name, kind: "comment", commentType: "thread", thread: Number(match[2]), title: `New reply on ${match[1] === "pull" ? "PR" : "issue"} #${match[2]}`, detail: comment.user?.login ?? "ghost", url: url.href, occurredAt: comment.created_at, source: "github" });
            }
            path = nextPage(result.response.headers.get("link")) ?? "";
        }
    } catch { available = false; }
    return { events, available };
}

export async function loadDiscussions(repo: DashboardRepo, owner: string, token: string, signal: AbortSignal): Promise<DashboardRecentEvent[]> {
    const response = await fetch("https://api.github.com/graphql", {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        signal, cache: "no-store", redirect: "error",
        body: JSON.stringify({ query: `query($owner:String!,$name:String!){repository(owner:$owner,name:$name){discussions(first:10,orderBy:{field:UPDATED_AT,direction:DESC}){nodes{id number title url createdAt comments(last:20){nodes{id url createdAt author{login} replies(last:5){nodes{id url createdAt author{login}}}}}}}}}`, variables: { owner, name: repo.name } }),
    });
    if (!response.ok) throw new Error("Discussions unavailable.");
    const result = await response.json() as { errors?: unknown[]; data?: { repository?: { discussions: { nodes: Discussion[] } } } };
    if (result.errors?.length || !result.data?.repository) throw new Error("Discussions unavailable.");
    return discussionActivity(repo, result.data.repository.discussions.nodes);
}
