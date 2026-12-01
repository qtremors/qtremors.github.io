import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DashboardData } from "@/lib/dashboard/types";
import { dashboard, repository } from "./dashboard-fixtures";

const state = vi.hoisted(() => ({
    row: {} as Record<string, unknown>,
    callbacks: [] as Array<() => Promise<void>>,
    writes: [] as Array<Record<string, unknown>>,
    fetch: vi.fn(),
    insert: vi.fn(),
    reads: 0, databaseDown: false, snapshots: [] as unknown[],
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: (callback: () => Promise<void>) => state.callbacks.push(callback) }));
vi.mock("@/lib/dashboard/github-client", () => ({ PUBLIC_CACHE_TTL: 900000, loadGitHubDashboard: state.fetch }));
vi.mock("@/lib/db", () => ({ db: {
    select: () => { state.reads++; if (state.databaseDown) throw new Error("Database offline"); return { from: (table: object) => ({ where: () => "refreshingUntil" in table
        ? Promise.resolve([state.row])
        : { orderBy: () => ({ limit: () => Promise.resolve([]) }) } }) }; },
    insert: state.insert,
    update: () => ({ set: (value: Record<string, unknown>) => {
        state.writes.push(value);
        return { where: () => ({
            returning: () => Promise.resolve([{ username: "qtremors" }]),
            then: (resolve: () => void) => Promise.resolve().then(resolve),
        }) };
    } }),
    transaction: async (callback: (tx: unknown) => Promise<void>) => callback({
        update: () => ({ set: (value: Record<string, unknown>) => ({ where: async () => { state.writes.push(value); state.row = { ...state.row, ...value }; } }) }),
        insert: () => ({ values: (value: unknown) => ({ onConflictDoUpdate: async () => { state.snapshots.push(value); } }) }),
    }),
} }));

const data = (): DashboardData => ({
    login: "qtremors", name: "Tremors", avatar: "", url: "https://github.com/qtremors", followers: 0,
    repos: [], releases: [], contributions: null, openItems: [], recentEvents: [], activityVersion: 2, fetchedAt: new Date().toISOString(), completed: 0,
    listComplete: true, authenticated: false, errors: [], remaining: 50, resetAt: null,
});

beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    state.callbacks = []; state.writes = []; state.reads = 0; state.databaseDown = false; state.snapshots = [];
    state.row = { username: "qtremors", payload: data(), fetchedAt: new Date(), refreshingUntil: null };
});

describe("shared GitHub cache", () => {
    it("retains failed fields but persists new stars without creating an incomplete snapshot", async () => {
        state.row.payload = dashboard(); state.row.fetchedAt = new Date(0);
        state.fetch.mockResolvedValueOnce(dashboard({ repos: [repository({ stars: 15, downloads: null, latestDownloads: null, latest: null, releaseCount: null, errors: ["Release data unavailable"] })], releases: [] }));
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        const result = await getPublicDashboard(true);
        expect(result.data.repos[0]).toMatchObject({ stars: 15, downloads: 20, errors: ["Release data unavailable"] });
        expect(result.data.releases).toHaveLength(1);
        expect(state.writes.some((value) => !!value.payload)).toBe(true);
        expect(state.snapshots).toHaveLength(0);
        expect(result.stale).toBe(true);
    });
    it("serves expired memory data during a database outage and backs off database retries", async () => {
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        await getPublicDashboard();
        state.databaseDown = true;
        const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 901000);
        try {
            const result = await getPublicDashboard();
            expect(result).toMatchObject({ cached: true, stale: true, refreshing: false });
            expect(result.data.errors[0]).toContain("Database unavailable");
            const reads = state.reads;
            await getPublicDashboard();
            expect(state.reads).toBe(reads);
        } finally { clock.mockRestore(); }
    });
    it("serves a fresh cache without a GitHub request or database write", async () => {
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        expect(await getPublicDashboard()).toMatchObject({ cached: true, stale: false });
        expect(state.fetch).not.toHaveBeenCalled();
        expect(state.insert).not.toHaveBeenCalled();
        expect(state.writes).toHaveLength(0);
        expect(await getPublicDashboard()).toMatchObject({ cached: true, stale: false });
        expect(state.reads).toBe(2);
    });
    it("returns stale data immediately and schedules refresh after the response", async () => {
        state.row.fetchedAt = new Date(0);
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        expect(await getPublicDashboard()).toMatchObject({ cached: true, stale: true });
        expect(state.callbacks).toHaveLength(1);
        expect(state.fetch).not.toHaveBeenCalled();
    });
    it("refreshes an older cache payload that has no contribution calendar field", async () => {
        const legacy = data();
        delete legacy.contributions;
        state.row.payload = legacy;
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        expect(await getPublicDashboard()).toMatchObject({ cached: true, stale: true });
        expect(state.callbacks).toHaveLength(1);
    });
    it("refreshes a cache payload that predates open issue and PR details", async () => {
        delete (state.row.payload as DashboardData).openItems;
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        expect(await getPublicDashboard()).toMatchObject({ stale: true });
        expect(state.callbacks).toHaveLength(1);
    });
    it("refreshes a cache payload that predates recent activity", async () => {
        delete (state.row.payload as DashboardData).recentEvents;
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        expect(await getPublicDashboard()).toMatchObject({ stale: true });
        expect(state.callbacks).toHaveLength(1);
    });
    it("keeps reads responsive while coalescing concurrent forced refreshes", async () => {
        state.row.fetchedAt = new Date(0);
        let rejectRefresh!: (error: Error) => void;
        state.fetch.mockReturnValueOnce(new Promise((_, reject) => { rejectRefresh = reject; }));
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        const first = getPublicDashboard(true), second = getPublicDashboard(true);
        await vi.waitFor(() => expect(state.fetch).toHaveBeenCalledOnce());
        expect(await getPublicDashboard()).toMatchObject({ cached: true, stale: true });
        rejectRefresh(new Error("GitHub unavailable"));
        expect((await Promise.all([first, second])).every((result) => result.cached)).toBe(true);
        expect(state.fetch).toHaveBeenCalledOnce();
    });
    it("keeps the saved payload and applies a cooldown after a failed refresh", async () => {
        state.row.fetchedAt = new Date(0);
        state.fetch.mockRejectedValueOnce(new Error("GitHub unavailable"));
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        const result = await getPublicDashboard(true);
        expect(result.data.errors[0]).toContain("last saved dashboard");
        expect(state.writes.some((value) => "payload" in value)).toBe(false);
        expect((state.writes.at(-1)?.refreshingUntil as Date).getTime()).toBeGreaterThan(Date.now());
    });
    it("refuses to persist an authenticated response in the public cache", async () => {
        state.row.fetchedAt = new Date(0);
        state.fetch.mockResolvedValueOnce({ ...data(), authenticated: true });
        const { getPublicDashboard } = await import("@/lib/dashboard/server");
        expect((await getPublicDashboard(true)).data.authenticated).toBe(false);
        expect(state.writes.some((value) => "payload" in value)).toBe(false);
        expect(state.fetch).toHaveBeenCalledWith(expect.objectContaining({ publicOnly: true }));
    });
});
