// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const auth = vi.hoisted(() => ({ adminExists: vi.fn(), createAdmin: vi.fn(), verifyAdminPassword: vi.fn(), setAdminCookie: vi.fn(), verifyAdminCookie: vi.fn(), changeAdminPassword: vi.fn(), getSessionInfo: vi.fn() }));
vi.mock("@/lib/auth", () => auth);
import { POST } from "@/app/api/auth/route";

const request = (body: object, origin = "http://localhost") => new NextRequest("http://localhost/api/auth", { method: "POST", headers: { "Content-Type": "application/json", origin }, body: JSON.stringify(body) });
beforeEach(() => { vi.resetAllMocks(); vi.stubEnv("ADMIN_SECRET", "test-trigger-word"); auth.adminExists.mockResolvedValue(true); auth.verifyAdminCookie.mockResolvedValue(false); });
afterEach(() => { vi.unstubAllEnvs(); });
describe("original trigger and password login", () => {
    it("recognizes the original trigger request without signing in or overwriting the password", async () => {
        const response = await POST(request({ username: "test-trigger-word" }));
        expect(response.status).toBe(200); expect(await response.json()).toMatchObject({ isSecret: true, needsSetup: false, isLoggedIn: false });
        expect(auth.setAdminCookie).not.toHaveBeenCalled(); expect(auth.createAdmin).not.toHaveBeenCalled();
    });
    it("accepts the terminal slash prefix and rejects an incorrect trigger", async () => {
        expect((await POST(request({ username: "/test-trigger-word" }))).status).toBe(200);
        expect((await POST(request({ username: "incorrect" }))).status).toBe(401);
        expect(auth.setAdminCookie).not.toHaveBeenCalled();
    });
    it("requires the existing password after recognizing the trigger", async () => {
        auth.verifyAdminPassword.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
        expect((await POST(request({ action: "login", password: "wrong" }))).status).toBe(401);
        expect(auth.setAdminCookie).not.toHaveBeenCalled();
        expect((await POST(request({ action: "login", password: "existing password" }))).status).toBe(200);
        expect(auth.verifyAdminPassword).toHaveBeenLastCalledWith("existing password"); expect(auth.setAdminCookie).toHaveBeenCalledOnce();
    });
    it("rejects a cross-origin trigger request", async () => {
        expect((await POST(request({ username: "test-trigger-word" }, "https://other.example"))).status).toBe(403);
        expect(auth.adminExists).not.toHaveBeenCalled();
    });
    it("accepts the real loopback authority without accepting a different port or host", async () => {
        const loopback = (origin: string) => new NextRequest("http://localhost:3010/api/auth", { method: "POST", headers: { "Content-Type": "application/json", host: "127.0.0.1:3010", origin }, body: JSON.stringify({ username: "test-trigger-word" }) });
        expect((await POST(loopback("http://127.0.0.1:3010"))).status).toBe(200);
        expect((await POST(loopback("http://127.0.0.1:3011"))).status).toBe(403);
        expect((await POST(loopback("http://127.0.0.1.attacker.example:3010"))).status).toBe(403);
    });
    it("reports setup only when no owner account exists", async () => {
        auth.adminExists.mockResolvedValue(false);
        expect(await (await POST(request({ username: "test-trigger-word" }))).json()).toMatchObject({ needsSetup: true });
        auth.createAdmin.mockResolvedValue(false);
        expect((await POST(request({ action: "setup", setupSecret: "test-trigger-word", password: "new long password" }))).status).toBe(409);
        expect(auth.setAdminCookie).not.toHaveBeenCalled();
    });
    it("keeps terminal password management behind the owner session and current password", async () => {
        const body = { action: "changePassword", currentPassword: "current", newPassword: "a new long password" };
        expect((await POST(request(body))).status).toBe(401);
        expect(auth.changeAdminPassword).not.toHaveBeenCalled();
        auth.verifyAdminCookie.mockResolvedValue(true);
        auth.changeAdminPassword.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
        expect((await POST(request(body))).status).toBe(401);
        expect((await POST(request(body))).status).toBe(200);
        expect(auth.changeAdminPassword).toHaveBeenLastCalledWith(body.currentPassword, body.newPassword);
        expect(auth.setAdminCookie).toHaveBeenCalledOnce();
    });
});
