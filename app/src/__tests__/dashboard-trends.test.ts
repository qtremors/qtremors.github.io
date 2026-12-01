import { describe, expect, it } from "vitest";
import { buildTrend, changeOver, coversWindow, dayRange, trafficTotals } from "@/lib/dashboard/trends";
import type { RepositoryHistory } from "@/lib/dashboard/daily";

const day = (date: string, downloads: number | null, stars: number, forks = 0) => ({
    date, downloads, stars, forks, latestDownloads: null, latestTag: null, releaseCount: null, issues: null, prs: null, releases: {},
});

const history: RepositoryHistory = {
    daily: {
        app: [day("2026-11-01", 100, 10), day("2026-11-03", 130, 12), day("2026-11-05", 160, 15)],
        tool: [day("2026-11-04", 5, 1)],
    },
    traffic: {
        app: [{ date: "2026-11-04", views: 7, viewUniques: 3, clones: 2, cloneUniques: 1 }, { date: "2026-11-05", views: 9, viewUniques: 4, clones: 0, cloneUniques: 0 }],
    },
};

describe("dashboard trends", () => {
    it("lists every day in a range", () => {
        expect(dayRange("2026-10-30", "2026-11-02")).toEqual(["2026-10-30", "2026-10-31", "2026-11-01", "2026-11-02"]);
    });

    it("carries cumulative values over days without a save and totals known lines", () => {
        const trend = buildTrend(history, "downloads", 0, undefined, "2026-11-05");
        expect(trend.dates).toEqual(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"]);
        expect(trend.series.find((s) => s.name === "app")!.values).toEqual([100, 100, 130, 130, 160]);
        expect(trend.series.find((s) => s.name === "tool")!.values).toEqual([null, null, null, 5, 5]);
        expect(trend.total).toEqual([100, 100, 130, 135, 165]);
    });

    it("limits the window but keeps the value saved before it", () => {
        const trend = buildTrend(history, "stars", 2, ["app"], "2026-11-05");
        expect(trend.dates).toEqual(["2026-11-04", "2026-11-05"]);
        expect(trend.series[0].values).toEqual([12, 15]);
    });

    it("treats views as per-day counts", () => {
        const trend = buildTrend(history, "views", 0, undefined, "2026-11-06");
        expect(trend.series[0].values).toEqual([7, 9, 0]);
    });

    it("reports change only with at least two saved days", () => {
        expect(changeOver(history.daily.app, "downloads", 30, "2026-11-05")).toBe(60);
        expect(changeOver(history.daily.tool, "downloads", 30, "2026-11-05")).toBeNull();
        expect(changeOver(undefined, "stars")).toBeNull();
    });

    it("sums the last 14 days of traffic", () => {
        expect(trafficTotals(history.traffic.app, 14, "2026-11-05")).toEqual({ views: 16, viewUniques: 7, clones: 2, cloneUniques: 1 });
        expect(trafficTotals(undefined)).toBeNull();
    });
    it("says a 30-day change covers 30 days only once that much history is saved", () => {
        expect(coversWindow(history, 30, "2026-11-05")).toBe(false); // history starts 1 Nov
        expect(coversWindow(history, 30, "2026-12-01")).toBe(true);
        expect(coversWindow({ daily: {}, traffic: {} })).toBe(false);
    });
});
