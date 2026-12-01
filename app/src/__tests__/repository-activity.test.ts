import { describe, expect, it, vi } from "vitest";
import { discussionActivity, loadRepositoryActivity } from "@/lib/dashboard/repository-activity";
import { normalizeActivity } from "@/lib/dashboard/recent-activity";
import { repository } from "./dashboard-fixtures";

describe("repository activity coverage", () => {
    it("reads the repository feed directly and includes replies on closed issues and merged PRs", async () => {
        const paths: string[] = [];
        const get = async <T>(path: string) => {
            paths.push(path);
            const data = path.includes("/issues/comments") ? [
                { id: 1, html_url: repository().url + "/issues/10#issuecomment-1", created_at: "2026-10-22T01:00:00Z", user: { login: "visitor" } },
                { id: 2, html_url: repository().url + "/pull/11#issuecomment-2", created_at: "2026-10-22T01:01:00Z", user: { login: "visitor" } },
                { id: 3, html_url: "https://other.example/issues/10", created_at: "2026-10-22T01:02:00Z", user: null },
                { id: 4, html_url: repository().url + "/issues/12", created_at: "2026-01-01T00:00:00Z", user: null },
            ] : [];
            return { data: data as T, response: new Response() };
        };
        const result = await loadRepositoryActivity(repository(), "qtremors", "2026-10-22T00:00:00Z", get);
        expect(result.available).toBe(true);
        expect(paths[0]).toBe("/repos/qtremors/example/events?per_page=100");
        expect(result.events.map((event) => event.title)).toEqual(["New reply on issue #10", "New reply on PR #11"]);
        expect(result.events[1].url).toContain("#issuecomment-2");
    });
    it("retains direct comments when the delayed repository feed fails", async () => {
        const get = vi.fn(async (path: string) => { if (path.includes("/events?")) throw new Error("Feed unavailable"); return { data: [], response: new Response() }; });
        const result = await loadRepositoryActivity(repository(), "qtremors", "2026-10-22", get as Parameters<typeof loadRepositoryActivity>[3]);
        expect(result.available).toBe(false);
        expect(get).toHaveBeenCalledTimes(2);
    });
    it("includes discussion openings, comments and nested replies with safe direct links", () => {
        const repo = repository();
        const events = discussionActivity(repo, [{ id: "D1", number: 2, title: "Question", url: repo.url + "/discussions/2", createdAt: "2026-10-20", comments: { nodes: [{ id: "C1", url: repo.url + "/discussions/2#discussioncomment-1", createdAt: "2026-10-21", author: { login: "visitor" }, replies: { nodes: [{ id: "R1", url: "https://other.example/reply", createdAt: "2026-10-22", author: null }] } }] } }]);
        expect(events.map((event) => event.kind)).toEqual(["discussion", "comment", "comment"]);
        expect(events[1].url).toContain("#discussioncomment-1");
        expect(events[2].url).toBe(repo.url + "/discussions");
        expect(events[2].commentType).toBe("discussion");
    });
    it("does not label updated or dismissed reviews as new reviews", () => {
        const base = { id: "1", type: "PullRequestReviewEvent", public: true, created_at: "2026-10-22", repo: { id: 1, name: "qtremors/example" }, actor: { login: "visitor" } };
        const payload = { pull_request: { number: 1, title: "Change" }, review: { id: 2, html_url: repository().url + "/pull/1#pullrequestreview-2" } };
        for (const action of ["dismissed", "updated"]) expect(normalizeActivity([{ ...base, payload: { ...payload, action } }], "qtremors", [repository()], true)).toEqual([]);
        expect(normalizeActivity([{ ...base, payload: { ...payload, action: "created" } }], "qtremors", [repository()], true)).toHaveLength(1);
    });
});
