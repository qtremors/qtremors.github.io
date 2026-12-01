import { describe, expect, it } from "vitest";
import { mergeDashboard } from "@/lib/dashboard/merge";
import { dashboard, repository } from "./dashboard-fixtures";

describe("partial refresh merging", () => {
    it("keeps successful zeros and deleted releases instead of reviving previous values", () => {
        const next = dashboard({ repos: [repository({ releaseCount: 0, downloads: 0, latestDownloads: 0, latest: null })], releases: [] });
        expect(mergeDashboard(dashboard(), next)).toMatchObject({ repos: [expect.objectContaining({ downloads: 0, latest: null })], releases: [] });
    });
    it("never retains removed repositories or imports a private baseline", () => {
        expect(mergeDashboard(dashboard(), dashboard({ repos: [], releases: [] })).repos).toEqual([]);
        const next = dashboard({ repos: [repository({ downloads: null })] });
        expect(mergeDashboard(dashboard({ authenticated: true }), next).repos[0].downloads).toBeNull();
    });
    it("retains unavailable open threads while accepting fresh results from healthy repositories", () => {
        const item = { id: 1, repo: "example", number: 1, title: "Question", kind: "issue" as const, url: "https://github.com/qtremors/example/issues/1", author: "visitor", comments: 1, updatedAt: "2026-10-22", labels: [] };
        const previous = dashboard({ openItems: [item] });
        const next = dashboard({ repos: [repository({ issues: null, prs: null, errors: ["Issues unavailable"] }), repository({ id: 2, name: "other", stars: 25 })], openItems: [{ ...item, id: 2, repo: "other" }] });
        const merged = mergeDashboard(previous, next);
        expect(merged.openItems?.map((entry) => entry.repo).sort()).toEqual(["example", "other"]);
        expect(merged.repos[1].stars).toBe(25);
    });
});
