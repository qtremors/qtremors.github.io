// @vitest-environment node
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecentActivity } from "@/app/(site)/dashboard/components/RecentActivity";
import { buildRecentActivity, normalizeActivity, type GitHubActivity } from "@/lib/dashboard/recent-activity";
import type { DashboardData, DashboardItem, DashboardRelease, DashboardRepo } from "@/lib/dashboard/types";

const repo: DashboardRepo = { id: 1, name: "example", description: "", url: "https://github.com/qtremors/example", language: "", topics: [], private: false, fork: false, archived: false, createdAt: "2026-01-01", pushedAt: "2026-10-22", stars: 10, forks: 0, size: 0, issues: 1, prs: 0, downloads: 20, latestDownloads: 20, releaseCount: 1, latest: null, errors: [] };
const release: DashboardRelease = { id: 2, repo: repo.name, tag: "v1", name: "v1", url: repo.url + "/releases/tag/v1", publishedAt: "2026-10-01T00:00:00Z", downloads: 20, prerelease: false, assets: [] };
const item: DashboardItem = { id: 3, repo: repo.name, number: 4, title: "A question", url: repo.url + "/issues/4", kind: "issue", author: "visitor", updatedAt: "2026-10-22T00:00:00Z", comments: 1, labels: [] };
const data = (overrides: Partial<DashboardData> = {}): DashboardData => ({ login: "qtremors", name: "Tremors", avatar: "", url: "https://github.com/qtremors", followers: 0, repos: [repo], releases: [release], openItems: [item], recentEvents: [], fetchedAt: "2026-10-22T00:00:00Z", completed: 1, listComplete: true, authenticated: false, errors: [], remaining: 100, resetAt: null, ...overrides });
const event = (overrides: Partial<GitHubActivity> = {}): GitHubActivity => ({ id: "10", type: "WatchEvent", public: true, created_at: "2026-10-22T00:30:00Z", repo: { id: 1, name: "qtremors/example" }, actor: { login: "visitor" }, payload: { action: "started" }, ...overrides });
const later = "2026-10-22T01:00:00Z";

describe("recent repository activity", () => {
    it("records positive star, existing release download, and thread reply changes at detection time", () => {
        const events = buildRecentActivity(data(), data({ fetchedAt: later, repos: [{ ...repo, stars: 12 }], releases: [{ ...release, downloads: 25 }], openItems: [{ ...item, comments: 3 }] }));
        const changes = events.filter((entry) => entry.source === "observed");
        expect(changes).toHaveLength(3);
        expect(changes.map((entry) => [entry.kind, entry.amount]).sort()).toEqual([["comment", 2], ["downloads", 5], ["stars", 2]]);
        expect(changes.every((entry) => entry.occurredAt === later && entry.since === data().fetchedAt)).toBe(true);
        expect(changes.find((entry) => entry.kind === "downloads")?.url).toBe(release.url);
    });
    it("does not invent count increases on the first observation, new releases, decreases, or unchanged refreshes", () => {
        expect(buildRecentActivity(null, data()).some((entry) => entry.source === "observed")).toBe(false);
        expect(buildRecentActivity(data(), data({ fetchedAt: later, repos: [{ ...repo, stars: 9 }], releases: [{ ...release, id: 99, downloads: 999 }], openItems: [{ ...item, comments: 0 }] })).some((entry) => entry.source === "observed")).toBe(false);
        expect(buildRecentActivity(data(), data()).some((entry) => entry.source === "observed")).toBe(false);
    });
    it("uses exact star and reply events without duplicating the observed increase", () => {
        const recentEvents = normalizeActivity([event(), event({ id: "11", type: "IssueCommentEvent", payload: { action: "created", issue: { number: 4, title: item.title }, comment: { id: 12, html_url: item.url + "#issuecomment-12" } } })], "qtremors", [repo], true);
        const events = buildRecentActivity(data(), data({ fetchedAt: later, recentEvents, repos: [{ ...repo, stars: 11 }], openItems: [{ ...item, comments: 2 }] }));
        expect(events.filter((entry) => entry.source === "observed")).toHaveLength(0);
        expect(events.filter((entry) => entry.kind === "stars" || entry.kind === "comment")).toHaveLength(2);
    });
    it("does not duplicate a recorded increase when GitHub delivers its event late", () => {
        const previous = data({ fetchedAt: later, repos: [{ ...repo, stars: 11 }] });
        previous.recentEvents = buildRecentActivity(data(), previous);
        const events = buildRecentActivity(previous, { ...previous, fetchedAt: "2026-10-22T02:00:00Z", recentEvents: normalizeActivity([event()], "qtremors", [repo], true) });
        expect(events.filter((entry) => entry.kind === "stars")).toHaveLength(1);
    });
    it("keeps PR review activity separate from general thread comment counts", () => {
        const recentEvents = normalizeActivity([event({ type: "PullRequestReviewEvent", payload: { action: "created", pull_request: { number: 4, title: item.title }, review: { id: 20, html_url: repo.url + "/pull/4#pullrequestreview-20" } } })], "qtremors", [repo], true);
        const comments = buildRecentActivity(data(), data({ fetchedAt: later, recentEvents, openItems: [{ ...item, comments: 2 }] })).filter((entry) => entry.kind === "comment");
        expect(comments.map((entry) => entry.commentType).sort()).toEqual(["review", "thread"]);
    });
    it("never seeds public history or count comparisons from owner-only results", () => {
        const previous = data({ authenticated: true, recentEvents: normalizeActivity([event()], "qtremors", [repo], false) });
        expect(buildRecentActivity(previous, data({ fetchedAt: later, repos: [{ ...repo, stars: 12 }] })).map((entry) => entry.kind)).toEqual(["release"]);
        expect(buildRecentActivity(data(), data({ fetchedAt: later, repos: [{ ...repo, private: true, stars: 12 }] }))).toEqual([]);
    });
    it("keeps the newest 100 records and renders only five clickable events with detection labels", () => {
        const recentEvents = normalizeActivity(Array.from({ length: 105 }, (_, index) => event({ id: String(index), created_at: new Date(Date.UTC(2026, 9, 1, index)).toISOString() })), "qtremors", [repo], true);
        const records = buildRecentActivity(null, data({ recentEvents, releases: [] }));
        expect(records).toHaveLength(100);
        expect(records[0].id).toBe("star:1:104");
        const html = renderToStaticMarkup(createElement(RecentActivity, { data: data({ recentEvents: records }) }));
        expect(html.match(/<li>/g)).toHaveLength(5);
        expect(html.match(/href="https:\/\/github.com\/qtremors\/example\/stargazers"/g)).toHaveLength(5);
        // Counted changes show the period between refreshes, not just the moment of counting.
        const observed = buildRecentActivity(data(), data({ fetchedAt: later, repos: [{ ...repo, stars: 12 }] }));
        const observedHtml = renderToStaticMarkup(createElement(RecentActivity, { data: data({ recentEvents: observed }) }));
        expect(observedHtml).toContain("Counted");
        expect(observedHtml).toContain("Counted between");
    });
    it("explains the empty baseline and an unavailable optional activity feed", () => {
        const html = renderToStaticMarkup(createElement(RecentActivity, { data: data({ activityAvailable: false }) }));
        expect(html).toContain("after the next daily refresh");
        expect(html).toContain("Some activity feeds are unavailable");
    });
});

describe("GitHub activity normalization", () => {
    it("links issue openings, PR openings, thread comments and reviews to their relevant GitHub pages", () => {
        const events = normalizeActivity([
            event({ type: "IssuesEvent", payload: { action: "opened", issue: { number: 4, title: "Issue" } } }),
            event({ type: "PullRequestEvent", payload: { action: "opened", number: 5, pull_request: { number: 5, title: "PR" } } }),
            event({ type: "IssueCommentEvent", payload: { action: "created", issue: { number: 5, title: "PR", pull_request: {} }, comment: { id: 7, html_url: repo.url + "/pull/5#issuecomment-7" } } }),
            event({ type: "PullRequestReviewCommentEvent", payload: { action: "created", pull_request: { number: 5, title: "PR" }, comment: { id: 8, html_url: repo.url + "/pull/5#discussion_r8" } } }),
        ], "qtremors", [repo], true);
        expect(events.map((entry) => entry.url)).toEqual([item.url, repo.url + "/pull/5", repo.url + "/pull/5#issuecomment-7", repo.url + "/pull/5#discussion_r8"]);
        expect(events.map((entry) => entry.kind)).toEqual(["issue", "pr", "comment", "comment"]);
    });
    it("excludes unrelated, private, and invalid events and rejects external comment URLs", () => {
        expect(normalizeActivity([event({ public: false }), event({ repo: { id: 2, name: "someone/else" } }), event({ repo: { id: 1, name: "someone/example" } }), event({ created_at: "invalid" })], "qtremors", [repo], true)).toEqual([]);
        const [reply] = normalizeActivity([event({ type: "IssueCommentEvent", payload: { action: "created", issue: { number: 4, title: "Issue" }, comment: { id: 7, html_url: "https://other.example/comment" } } })], "qtremors", [repo], true);
        expect(reply.url).toBe(item.url);
    });
});
