import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { adminExists, createAdmin, verifyAdminPassword, setAdminCookie, verifyAdminCookie, changeAdminPassword, getSessionInfo } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";

export async function GET() {
    return NextResponse.json({ exists: await adminExists(), isLoggedIn: await verifyAdminCookie() }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest) {
    const csrf = validateCsrf(request);
    if (!csrf.valid) return NextResponse.json({ error: csrf.error }, { status: 403 });
    try {
        const body = await request.json();
        // Preserve the original terminal trigger contract. This only opens the
        // password prompt and never creates an authenticated session.
        if (typeof body.username === "string" && !body.action && body.password === undefined) {
            const secret = process.env.ADMIN_SECRET;
            const supplied = body.username.replace(/^\//, "");
            if (!secret || supplied.length > 256 || Buffer.byteLength(secret) !== Buffer.byteLength(supplied) || !crypto.timingSafeEqual(Buffer.from(secret), Buffer.from(supplied))) return NextResponse.json({ error: "Unknown command or trigger word." }, { status: 401 });
            return NextResponse.json({ success: true, isSecret: true, needsSetup: !await adminExists(), isLoggedIn: await verifyAdminCookie(), sessionInfo: await getSessionInfo() }, { headers: { "Cache-Control": "no-store" } });
        }
        if (body.action === "changePassword") {
            if (!await verifyAdminCookie()) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
            if (typeof body.currentPassword !== "string" || body.currentPassword.length > 256 || typeof body.newPassword !== "string" || body.newPassword.length < 12 || body.newPassword.length > 256) return NextResponse.json({ error: "Use a new password of 12 to 256 characters." }, { status: 400 });
            if (!await changeAdminPassword(body.currentPassword, body.newPassword)) return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
            await setAdminCookie();
            return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
        }
        if (typeof body.password !== "string" || body.password.length > 256) return NextResponse.json({ error: "Enter a valid password." }, { status: 400 });
        if (body.action === "setup") {
            const secret = process.env.ADMIN_SECRET;
            const supplied = typeof body.setupSecret === "string" ? body.setupSecret : "";
            if (!secret || !supplied || Buffer.byteLength(secret) !== Buffer.byteLength(supplied) || !crypto.timingSafeEqual(Buffer.from(secret), Buffer.from(supplied))) {
                return NextResponse.json({ error: "A valid setup secret is required." }, { status: 403 });
            }
            if (body.password.length < 12) return NextResponse.json({ error: "Use a password of at least 12 characters." }, { status: 400 });
            if (!await createAdmin(body.password)) return NextResponse.json({ error: "The owner account already exists." }, { status: 409 });
        } else if (body.action === "login") {
            if (!await verifyAdminPassword(body.password)) return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
        } else return NextResponse.json({ error: "Unknown action." }, { status: 400 });
        await setAdminCookie();
        return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
    } catch { return NextResponse.json({ error: "Could not sign in. Try again." }, { status: 500 }); }
}
