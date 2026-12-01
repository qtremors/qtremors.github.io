// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadStarHistory } from "@/lib/dashboard/stars";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const response = (data: unknown, headers?: Record<string, string>, status = 200) => new Response(JSON.stringify(data), { status, headers });

describe("GitHub star history", () => {
    it("paginates canonical repository links, sorts oldest first, preserves zero weeks, and accumulates additions", async () => {
        vi.stubEnv("GITHUB_TOKEN", "test-token");
        const fetchMock = vi.fn(async (url: URL) => url.searchParams.has("page")
            ? response([{ week: 1700000000, total: 2 }, { week: 1700604800, total: 0 }])
            : response([{ week: 1701209600, total: 3 }], { link: '<https://api.github.com/repositories/123/stargazers/history?page=2>; rel="next"' }));
        vi.stubGlobal("fetch", fetchMock);
        const history = await loadStarHistory("qtremors", "arcile", 4);
        expect(history.stars).toBe(4); // Current stars need not equal lifetime additions.
        expect(history.weeks.map(({ count, total }) => ({ count, total }))).toEqual([{ count: 2, total: 2 }, { count: 0, total: 2 }, { count: 3, total: 5 }]);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(fetchMock.mock.calls[0][0].href).toContain("/repos/qtremors/arcile/stargazers/history");
    });
    it("never follows pagination to another host or a different API resource", async () => {
        for (const target of ["https://other.example/collect", "https://api.github.com/user"]) {
            const fetchMock = vi.fn(async () => response([], { link: `<${target}>; rel="next"` }));
            vi.stubGlobal("fetch", fetchMock);
            await expect(loadStarHistory("qtremors", "arcile", 1)).rejects.toThrow("pagination");
            expect(fetchMock).toHaveBeenCalledOnce();
        }
    });
    it("rejects malformed counts instead of fabricating a chart", async () => {
        vi.stubGlobal("fetch", vi.fn(async () => response([{ week: 1700000000, total: -1 }])));
        await expect(loadStarHistory("qtremors", "arcile", 1)).rejects.toThrow("Invalid star history");
    });
    it("carries GitHub's reset time into the cache retry cooldown", async () => {
        const reset = Math.ceil(Date.now() / 1000) + 3600;
        vi.stubGlobal("fetch", vi.fn(async () => response({}, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) }, 403)));
        await expect(loadStarHistory("qtremors", "arcile", 1)).rejects.toMatchObject({ retryAt: reset * 1000 });
    });
});
