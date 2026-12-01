import crypto from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { admin } from "./db/schema";

const COOKIE = "admin_session";
const MAX_AGE = 86400;
const randomSecret = crypto.randomBytes(32).toString("hex");

function signingSecret() {
    const secret = process.env.AUTH_SECRET;
    if (secret && secret.length >= 32) return secret;
    if (secret) return crypto.createHash("sha256").update(secret + "tremors-auth-v1-stable").digest("hex");
    const fallback = process.env.ADMIN_SECRET;
    return fallback && !["your_secret_command", "default-site-secret"].includes(fallback)
        ? crypto.createHash("sha256").update(fallback + "-tremors-auth-v1-stable").digest("hex") : randomSecret;
}

export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString("hex");
    return salt + ":" + crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
}
export function verifyPassword(password: string, stored: string): boolean {
    const [salt, expected] = stored.split(":");
    if (!salt || !expected || !/^[a-f0-9]{128}$/.test(expected)) return false;
    const actual = crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}
export async function adminExists() {
    return (await db.select({ id: admin.id }).from(admin).where(eq(admin.id, "main")).limit(1)).length > 0;
}
export async function createAdmin(password: string) {
    return (await db.insert(admin).values({ passwordHash: hashPassword(password) }).onConflictDoNothing().returning({ id: admin.id })).length > 0;
}
export async function verifyAdminPassword(password: string) {
    const [owner] = await db.select({ passwordHash: admin.passwordHash }).from(admin).where(eq(admin.id, "main")).limit(1);
    return !!owner && verifyPassword(password, owner.passwordHash);
}
export async function changeAdminPassword(currentPassword: string, newPassword: string) {
    const [owner] = await db.select({ passwordHash: admin.passwordHash }).from(admin).where(eq(admin.id, "main")).limit(1);
    if (!owner || !verifyPassword(currentPassword, owner.passwordHash)) return false;
    await db.update(admin).set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() }).where(eq(admin.id, "main"));
    return true;
}
export async function getSessionInfo() {
    if (!await verifyAdminCookie()) return null;
    const value = (await cookies()).get(COOKIE)!.value;
    const payload = JSON.parse(Buffer.from(value.split(".")[0], "base64").toString("utf8"));
    return { expiresIn: Math.max(0, Math.floor((MAX_AGE * 1000 - (Date.now() - payload.timestamp)) / 1000)) };
}
export async function setAdminCookie() {
    const payload = JSON.stringify({ admin: true, timestamp: Date.now(), nonce: crypto.randomBytes(8).toString("hex") });
    const signature = crypto.createHmac("sha256", signingSecret()).update(payload).digest("hex");
    (await cookies()).set(COOKIE, Buffer.from(payload).toString("base64") + "." + signature, {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: MAX_AGE, path: "/",
    });
}
export async function clearAdminCookie() { (await cookies()).delete(COOKIE); }
export async function verifyAdminCookie(): Promise<boolean> {
    try {
        const value = (await cookies()).get(COOKIE)?.value;
        if (!value) return false;
        const parts = value.split(".");
        if (parts.length !== 2 || !/^[a-f0-9]{64}$/.test(parts[1])) return false;
        const payload = Buffer.from(parts[0], "base64").toString("utf8");
        const signature = crypto.createHmac("sha256", signingSecret()).update(payload).digest("hex");
        if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(parts[1]))) return false;
        const decoded = JSON.parse(payload);
        const age = Date.now() - decoded.timestamp;
        return decoded.admin === true && Number.isFinite(age) && age >= 0 && age < MAX_AGE * 1000;
    } catch { return false; }
}
