// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { ThemeProvider } from "@/components/ThemeProvider";

const state = vi.hoisted(() => ({ isAdmin: false, setIsAdmin: vi.fn() }));
vi.mock("@/components/AdminContext", () => ({ useAdmin: () => state }));
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));
import { SiteHeader } from "@/components/site/OriginalMarkup";
import { GitHubDashboard } from "@/app/(site)/dashboard/GitHubDashboard";
import { StatusBar } from "@/app/(app)/terminal/components/StatusBar";
import { THEMES } from "@/app/(app)/terminal/lib";

beforeEach(() => { state.isAdmin = false; });
describe("admin-only presentation", () => {
    it("links the terminal and nexus for visitors, and home, dashboard and terminal from the terminal", () => {
        const header = renderToString(createElement(ThemeProvider, null, createElement(SiteHeader)));
        const terminal = renderToString(createElement(StatusBar, { theme: THEMES.rosepine, themeId: "rosepine", font: "mono", isAdmin: false }));
        for (const href of ["/#home", "/terminal", "/nexus"]) expect(header).toContain(`href="${href}"`);
        for (const href of ["/", "/dashboard", "/terminal"]) expect(terminal).toContain(`href="${href}"`);
    });
    it("keeps owner controls and the dashboard icon out of a visitor's markup", () => {
        const header = renderToString(createElement(ThemeProvider, null, createElement(SiteHeader)));
        const dashboard = renderToString(createElement(GitHubDashboard));
        expect(header).not.toContain('title="Dashboard"');
        for (const text of ["Trigger word", "Include private", "Public only", "Sign out"]) expect(dashboard).not.toContain(text);
    });
    it("shows the dashboard icon and owner actions to a verified owner", () => {
        state.isAdmin = true;
        expect(renderToString(createElement(ThemeProvider, null, createElement(SiteHeader)))).toContain('title="Dashboard"');
        const dashboard = renderToString(createElement(GitHubDashboard));
        for (const text of ["Refresh", "Include private", "Sign out"]) expect(dashboard).toContain(text);
    });
});
