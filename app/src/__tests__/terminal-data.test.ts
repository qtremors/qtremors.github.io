import { beforeEach, describe, expect, it, vi } from "vitest";
import { dashboard } from "./dashboard-fixtures";
const state = vi.hoisted(() => ({ cached: vi.fn(), preferences: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/dashboard/server", () => ({ getCachedPublicDashboard: state.cached }));
vi.mock("@/lib/db", () => ({ db: { select: () => ({ from: state.preferences }) } }));
import { getTerminalData } from "@/lib/terminal-data";
beforeEach(() => { vi.resetAllMocks(); state.preferences.mockResolvedValue([]); });
describe("terminal startup", () => {
    it("renders the shell and login with no GitHub cache or available preference store", async () => {
        state.cached.mockResolvedValue(null); state.preferences.mockRejectedValue(new Error("Database offline"));
        const result = await getTerminalData();
        expect(result).toMatchObject({ error: null, repos: [], user: null });
        expect(result.notice).toContain("owner sign-in still work");
    });
    it("adapts saved repositories without requiring a GitHub refresh", async () => {
        state.cached.mockResolvedValue(dashboard()); state.preferences.mockResolvedValue([{ id: 1, hidden: true }]);
        expect((await getTerminalData()).repos[0]).toMatchObject({ id: 1, hidden: true, stargazers_count: 10 });
    });
});
