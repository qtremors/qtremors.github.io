// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { publicLoad, privateLoad, verifyCookie, stars } = vi.hoisted(() => ({ publicLoad: vi.fn(), privateLoad: vi.fn(), verifyCookie: vi.fn(), stars: vi.fn() }));
vi.mock("@/lib/dashboard/server", () => ({ getPublicDashboard: publicLoad, getPrivateDashboard: privateLoad }));
vi.mock("@/lib/auth", () => ({ verifyAdminCookie: verifyCookie }));
vi.mock("@/lib/dashboard/star-history", () => ({ getRepositoryStars: stars }));
import { GET } from "@/app/api/dashboard/stars/route";

beforeEach(() => { vi.resetAllMocks(); verifyCookie.mockResolvedValue(false); });
describe("repository star history access", () => {
    it("rejects signed-out private requests before any data access", async () => {
        expect((await GET(new NextRequest("http://localhost/api/dashboard/stars?repo=secret&private=1"))).status).toBe(401);
        expect(privateLoad).not.toHaveBeenCalled(); expect(stars).not.toHaveBeenCalled();
    });
    it("only allows repositories belonging to the selected dashboard", async () => {
        publicLoad.mockResolvedValue({ data: { login: "qtremors", repos: [{ name: "secret", private: true }] } });
        expect((await GET(new NextRequest("http://localhost/api/dashboard/stars?repo=secret"))).status).toBe(404);
        expect((await GET(new NextRequest("http://localhost/api/dashboard/stars?repo=other"))).status).toBe(404);
        expect(stars).not.toHaveBeenCalled();
    });
    it("returns private history only to the owner with no HTTP caching", async () => {
        verifyCookie.mockResolvedValue(true);
        const repo = { name: "secret", private: true };
        privateLoad.mockResolvedValue({ data: { login: "qtremors", repos: [repo] } });
        stars.mockResolvedValue({ data: { weeks: [] }, stale: false });
        const result = await GET(new NextRequest("http://localhost/api/dashboard/stars?repo=secret&private=1"));
        expect(result.status).toBe(200); expect(result.headers.get("cache-control")).toBe("private, no-store");
        expect(stars).toHaveBeenCalledWith("qtremors", repo); expect(publicLoad).not.toHaveBeenCalled();
    });
    it("does not expose database errors to the client", async () => {
        publicLoad.mockRejectedValue(new Error("database credentials and internal query"));
        const result = await GET(new NextRequest("http://localhost/api/dashboard/stars?repo=arcile"));
        expect(result.status).toBe(503); expect(await result.text()).not.toContain("credentials");
    });
});
