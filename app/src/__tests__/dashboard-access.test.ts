// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { ThemeProvider } from "@/components/ThemeProvider";

const { publicLoad, privateLoad, verifyCookie } = vi.hoisted(() => ({ publicLoad: vi.fn(), privateLoad: vi.fn(), verifyCookie: vi.fn() }));
vi.mock("@/lib/dashboard/server", () => ({ getPublicDashboard: publicLoad, getPrivateDashboard: privateLoad }));
vi.mock("@/lib/auth", () => ({ verifyAdminCookie: verifyCookie }));
import { GET } from "@/app/api/dashboard/route";

beforeEach(() => { vi.resetAllMocks(); verifyCookie.mockResolvedValue(false); });
afterEach(() => { vi.unstubAllEnvs(); });

describe("dashboard access", () => {
    it("rejects private data requests before calling GitHub when signed out", async () => {
        const response = await GET(new NextRequest("http://localhost:3000/api/dashboard?private=1"));
        expect(response.status).toBe(401);
        expect(privateLoad).not.toHaveBeenCalled();
        expect(publicLoad).not.toHaveBeenCalled();
    });
    it("does not let visitors force server refreshes", async () => {
        publicLoad.mockResolvedValue({ data: { login: "qtremors" }, history: [], cached: true });
        const response = await GET(new NextRequest("http://localhost:3000/api/dashboard?refresh=1"));
        expect(response.status).toBe(200);
        expect(publicLoad).toHaveBeenCalledWith(false);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
    });
    it("permits a signed-in owner's private view without public caching", async () => {
        verifyCookie.mockResolvedValue(true);
        privateLoad.mockResolvedValue({ data: { authenticated: true }, history: [], cached: false });
        const response = await GET(new NextRequest("http://localhost:3000/api/dashboard?private=1"));
        expect(response.status).toBe(200);
        expect(privateLoad).toHaveBeenCalledOnce();
        expect(publicLoad).not.toHaveBeenCalled();
        expect(response.headers.get("cache-control")).toBe("private, no-store");
    });
});

describe("origin checks and server rendering", () => {
    it("rejects a prefix lookalike of an allowed origin", async () => {
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://portfolio.example");
        vi.resetModules();
        const { validateCsrf } = await import("@/lib/csrf");
        const result = validateCsrf(new NextRequest("https://portfolio.example/api/auth", { method: "POST", headers: { origin: "https://portfolio.example.attacker.example", host: "portfolio.example" } }));
        expect(result.valid).toBe(false);
        expect(validateCsrf(new NextRequest("https://portfolio.example/api/auth", { method: "POST", headers: { origin: "https://portfolio.example", host: "portfolio.example" } })).valid).toBe(true);
    });
    it("renders page content before client theme initialization", () => {
        expect(renderToString(createElement(ThemeProvider, null, createElement("p", null, "Already visible")))).toContain("Already visible");
    });
});
