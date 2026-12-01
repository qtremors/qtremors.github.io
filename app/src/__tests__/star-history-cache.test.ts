// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DashboardRepo, StarHistory } from "@/lib/dashboard/types";

const state = vi.hoisted(() => ({ row: {} as { payload: StarHistory | null; fetchedAt: Date; refreshingUntil: Date | null }, load: vi.fn(), writes: [] as Record<string, unknown>[], claimed: true, reads: 0 }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/dashboard/stars", () => ({ loadStarHistory: state.load }));
vi.mock("@/lib/db", () => ({ db: {
    select: () => { state.reads++; return { from: () => ({ where: async () => [state.row] }) }; },
    update: () => ({ set: (value: Record<string, unknown>) => { state.writes.push(value); return { where: () => ({ returning: async () => state.claimed ? [{ repository: "qtremors/arcile" }] : [], then: (resolve: () => void) => Promise.resolve().then(resolve) }) }; } }),
} }));
const repo = { name: "arcile", stars: 5, private: false } as DashboardRepo;
const history = (): StarHistory => ({ fetchedAt: new Date().toISOString(), stars: 5, weeks: [{ date: "2026-01-01T00:00:00Z", count: 5, total: 5 }] });

beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); state.row = { payload: history(), fetchedAt: new Date(), refreshingUntil: null }; state.writes = []; state.claimed = true; state.reads = 0; });
describe("star history cache", () => {
    it("reads a fresh database cache without calling GitHub", async () => {
        const { getRepositoryStars } = await import("@/lib/dashboard/star-history");
        expect((await getRepositoryStars("qtremors", repo)).stale).toBe(false); expect(state.load).not.toHaveBeenCalled(); expect(state.writes).toHaveLength(0);
        await getRepositoryStars("qtremors", repo); expect(state.reads).toBe(1);
    });
    it("coalesces concurrent loads and refreshes when the repository's star count changes", async () => {
        state.row.fetchedAt = new Date(Date.now() - 120000); state.load.mockResolvedValue(history());
        const { getRepositoryStars } = await import("@/lib/dashboard/star-history");
        await Promise.all([getRepositoryStars("qtremors", { ...repo, stars: 6 }), getRepositoryStars("qtremors", { ...repo, stars: 6 })]);
        expect(state.load).toHaveBeenCalledOnce(); expect(state.writes.some((item) => "payload" in item)).toBe(true);
    });
    it("serves saved history without GitHub traffic when another refresh holds the lease", async () => {
        state.row.fetchedAt = new Date(0); state.claimed = false;
        const { getRepositoryStars } = await import("@/lib/dashboard/star-history");
        expect((await getRepositoryStars("qtremors", repo)).stale).toBe(true); expect(state.load).not.toHaveBeenCalled();
    });
    it("preserves saved history and applies a retry cooldown on failure", async () => {
        state.row.fetchedAt = new Date(0); const reset = Date.now() + 3600000; state.load.mockRejectedValue(Object.assign(new Error("GitHub unavailable"), { retryAt: reset }));
        const { getRepositoryStars } = await import("@/lib/dashboard/star-history");
        expect((await getRepositoryStars("qtremors", repo)).stale).toBe(true);
        expect(state.writes.at(-1)).toEqual({ refreshingUntil: new Date(reset) }); expect(state.writes.some((item) => "payload" in item)).toBe(false);
    });
    it("keeps private history entirely in process memory", async () => {
        state.load.mockResolvedValue(history());
        const { getRepositoryStars } = await import("@/lib/dashboard/star-history");
        await getRepositoryStars("qtremors", { ...repo, private: true }); await getRepositoryStars("qtremors", { ...repo, private: true });
        expect(state.load).toHaveBeenCalledOnce(); expect(state.reads).toBe(0); expect(state.writes).toHaveLength(0);
    });
});
