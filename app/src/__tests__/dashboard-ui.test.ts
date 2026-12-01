// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dashboard, repository } from "./dashboard-fixtures";
const state = vi.hoisted(() => ({ isAdmin: false, setIsAdmin: vi.fn() }));
vi.mock("@/components/AdminContext", () => ({ useAdmin: () => state }));
import { GitHubDashboard } from "@/app/(site)/dashboard/GitHubDashboard";
import { RepositoryInsights } from "@/app/(site)/dashboard/components/RepositoryInsights";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
const response = (body: unknown) => ({ ok: true, json: async () => body });

describe("dashboard refresh transitions", () => {
    it("reloads the star graph when a dashboard refresh changes the star count", async () => {
        const fetch = vi.fn(async () => response({ data: { fetchedAt: new Date().toISOString(), stars: 10, weeks: [] }, stale: false }));
        vi.stubGlobal("fetch", fetch);
        const view = render(createElement(RepositoryInsights, { data: dashboard(), selected: "example", onSelect: vi.fn(), colorFor: () => 1 }));
        await waitFor(() => expect(screen.getByText("No stars yet.")).toBeTruthy());
        view.rerender(createElement(RepositoryInsights, { data: dashboard({ repos: [repository({ stars: 11 })] }), selected: "example", onSelect: vi.fn(), colorFor: () => 1 }));
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    });
    it("automatically replaces stale results without resetting the current search", async () => {
        vi.useFakeTimers();
        const first = { data: dashboard(), history: [], cached: true, stale: true, refreshing: true, isAdmin: false };
        const fetch = vi.fn().mockResolvedValueOnce(response(first)).mockResolvedValue(response({ ...first, data: dashboard({ repos: [repository({ stars: 15 })] }), stale: false, refreshing: false }));
        vi.stubGlobal("fetch", fetch);
        await act(async () => { render(createElement(GitHubDashboard)); });
        fireEvent.change(screen.getByPlaceholderText("Find a repository"), { target: { value: "example" } });
        // Count dashboard reads only; history and star-history requests are separate.
        await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
        expect(fetch.mock.calls.filter(([url]) => String(url).startsWith("/api/dashboard?"))).toHaveLength(2);
        expect((screen.getByPlaceholderText("Find a repository") as HTMLInputElement).value).toBe("example");
        expect(screen.queryByText(/Updates appear here automatically/)).toBeNull();
    });
    it("keeps working when saved history is missing or malformed", async () => {
        const fetch = vi.fn(async (url: string) => response(String(url).startsWith("/api/dashboard/history") ? { unexpected: true } : { data: dashboard(), cached: true, stale: false, isAdmin: false }));
        vi.stubGlobal("fetch", fetch);
        await act(async () => { render(createElement(GitHubDashboard)); });
        await waitFor(() => expect(screen.getByText("Repositories")).toBeTruthy());
        expect(screen.getByText(/No saved history for this metric yet/)).toBeTruthy();
    });
    it("stops automatic checks after six retries and cancels them on unmount", async () => {
        vi.useFakeTimers();
        const fetch = vi.fn(async (_url: string) => response({ data: dashboard({ repos: [], releases: [] }), history: [], cached: true, stale: true, refreshing: true, isAdmin: false }));
        vi.stubGlobal("fetch", fetch);
        let view!: ReturnType<typeof render>;
        await act(async () => { view = render(createElement(GitHubDashboard)); });
        for (const delay of [5000, 10000, 20000, 30000, 45000, 60000, 300000]) await act(async () => { await vi.advanceTimersByTimeAsync(delay); });
        // One dashboard read plus six automatic retries; each read also loads saved history.
        expect(fetch.mock.calls.filter(([url]) => String(url).startsWith("/api/dashboard?"))).toHaveLength(7);
        view.unmount();
        const calls = fetch.mock.calls.length;
        await act(async () => { await vi.advanceTimersByTimeAsync(300000); });
        expect(fetch).toHaveBeenCalledTimes(calls);
    });
});
