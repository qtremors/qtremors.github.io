import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const url = "https://api.github.com/repos/qtremors/example/releases?per_page=100";
beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

describe("conditional GitHub requests", () => {
    it("reuses an unchanged response and pagination while keeping current rate headers", async () => {
        const fetch = vi.fn().mockResolvedValueOnce(new Response('[{"id":1}]', { headers: { etag: '"v1"', link: '<https://api.github.com/repos/qtremors/example/releases?page=2>; rel="next"' } })).mockResolvedValueOnce(new Response(null, { status: 304, headers: { "x-ratelimit-remaining": "4999" } }));
        vi.stubGlobal("fetch", fetch);
        const { conditionalGitHubGet } = await import("@/lib/dashboard/conditional");
        const options = { headers: { Authorization: "Bearer owner-token" } };
        await conditionalGitHubGet(url, options);
        const response = await conditionalGitHubGet(url, options);
        expect(new Headers(fetch.mock.calls[1][1].headers).get("If-None-Match")).toBe('"v1"');
        expect(await response.json()).toEqual([{ id: 1 }]);
        expect(response.headers.get("link")).toContain("page=2");
        expect(response.headers.get("x-ratelimit-remaining")).toBe("4999");
    });
    it("never reuses private responses across tokens or API representations", async () => {
        const fetch = vi.fn(async () => new Response("[]", { headers: { etag: '"v1"' } }));
        vi.stubGlobal("fetch", fetch);
        const { conditionalGitHubGet } = await import("@/lib/dashboard/conditional");
        await conditionalGitHubGet(url, { headers: { Authorization: "Bearer first" } });
        await conditionalGitHubGet(url, { headers: { Authorization: "Bearer second" } });
        await conditionalGitHubGet(url, { headers: { Authorization: "Bearer first", Accept: "application/vnd.github.star+json" } });
        for (const call of fetch.mock.calls as unknown as [string, RequestInit][]) expect(new Headers(call[1].headers).has("If-None-Match")).toBe(false);
    });
    it("keeps changed responses fresh and propagates failures instead of masking them", async () => {
        const fetch = vi.fn().mockResolvedValueOnce(new Response("[]", { headers: { etag: '"v1"' } })).mockResolvedValueOnce(new Response('[{"id":2}]', { headers: { etag: '"v2"' } })).mockResolvedValueOnce(new Response("{}", { status: 403 }));
        vi.stubGlobal("fetch", fetch);
        const { conditionalGitHubGet } = await import("@/lib/dashboard/conditional");
        await conditionalGitHubGet(url, {});
        expect(await (await conditionalGitHubGet(url, {})).json()).toEqual([{ id: 2 }]);
        expect((await conditionalGitHubGet(url, {})).status).toBe(403);
        expect(new Headers(fetch.mock.calls[2][1].headers).get("If-None-Match")).toBe('"v2"');
    });
    it("rejects foreign pagination hosts before attaching credentials", async () => {
        const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
        const { conditionalGitHubGet } = await import("@/lib/dashboard/conditional");
        await expect(conditionalGitHubGet("https://other.example/collect", { headers: { Authorization: "Bearer secret" } })).rejects.toThrow("Unexpected GitHub API address");
        expect(fetch).not.toHaveBeenCalled();
    });
});
