// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({ owner: false, writes: [] as unknown[], removed: 0, load: vi.fn() }));
vi.mock("@/lib/auth", () => ({ verifyAdminCookie: async () => state.owner }));
vi.mock("@/lib/dashboard/server", () => ({ getPublicDashboard: state.load }));
vi.mock("@/lib/db", () => ({ db: {
    insert: () => ({ values: (value: unknown) => ({ onConflictDoUpdate: async () => { state.writes.push(value); } }) }),
    delete: () => ({ where: async () => { state.removed++; } }),
} }));
import { PATCH } from "@/app/api/admin/repos/route";
const request = (body: object, origin = "http://localhost") => new NextRequest("http://localhost/api/admin/repos", { method: "PATCH", headers: { "Content-Type": "application/json", origin }, body: JSON.stringify(body) });
beforeEach(() => { state.owner = false; state.writes = []; state.removed = 0; vi.clearAllMocks(); state.load.mockResolvedValue({ data: { repos: [{ id: 1 }] } }); });

describe("original terminal visibility controls", () => {
    it("rejects visitors before accessing repository data", async () => {
        expect((await PATCH(request({ id: 1, hidden: true }))).status).toBe(401);
        expect(state.load).not.toHaveBeenCalled(); expect(state.writes).toHaveLength(0);
    });
    it("rejects cross-origin writes even with an owner session", async () => {
        state.owner = true;
        expect((await PATCH(request({ id: 1, hidden: true }, "https://other.example"))).status).toBe(403);
        expect(state.writes).toHaveLength(0);
    });
    it("persists hide/show preferences for known repositories", async () => {
        state.owner = true;
        expect((await PATCH(request({ id: 1, hidden: true }))).status).toBe(200);
        expect(state.writes).toEqual([{ id: 1, hidden: true }]);
        expect((await PATCH(request({ id: 1, hidden: false }))).status).toBe(200);
        expect(state.removed).toBe(1);
    });
    it("rejects invalid inputs and unknown repositories without writing", async () => {
        state.owner = true;
        expect((await PATCH(request({ id: 1, hidden: "yes" }))).status).toBe(400);
        expect((await PATCH(request({ id: 2, hidden: true }))).status).toBe(404);
        expect(state.writes).toHaveLength(0);
    });
});
