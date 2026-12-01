import { createHash } from "node:crypto";

interface SavedResponse { etag: string; body: string; headers: Headers; bytes: number; savedAt: number }
const saved = new Map<string, SavedResponse>();
const MAX_BYTES = 8 * 1024 * 1024;
let bytes = 0;

/** Bounded process-only response cache, isolated by token and API representation. */
export async function conditionalGitHubGet(url: string, options: RequestInit): Promise<Response> {
    if (new URL(url).origin !== "https://api.github.com") throw new Error("Unexpected GitHub API address.");
    const headers = new Headers(options.headers);
    const identity = [headers.get("authorization"), headers.get("accept"), headers.get("x-github-api-version")].join("\n");
    const key = createHash("sha256").update(identity).digest("hex") + ":" + url;
    let cached = saved.get(key);
    if (cached && Date.now() - cached.savedAt > 6 * 3600000) {
        saved.delete(key); bytes -= cached.bytes; cached = undefined;
    }
    if (cached) headers.set("If-None-Match", cached.etag);
    const response = await fetch(url, { ...options, method: "GET", headers, cache: "no-store", redirect: "error" });
    if (response.status === 304 && cached) {
        saved.delete(key); saved.set(key, cached);
        const merged = new Headers(cached.headers);
        response.headers.forEach((value, name) => merged.set(name, value));
        return new Response(cached.body, { status: 200, headers: merged });
    }
    const etag = response.headers.get("etag");
    if (!response.ok || !etag) return response;
    const body = await response.text();
    const size = Buffer.byteLength(body);
    if (cached) { saved.delete(key); bytes -= cached.bytes; }
    if (size <= 512 * 1024) {
        while (bytes + size > MAX_BYTES || saved.size >= 256) {
            const oldest = saved.keys().next().value;
            if (oldest === undefined) break;
            bytes -= saved.get(oldest)!.bytes; saved.delete(oldest);
        }
        saved.set(key, { etag, body, headers: new Headers(response.headers), bytes: size, savedAt: Date.now() });
        bytes += size;
    }
    return new Response(body, { status: response.status, headers: response.headers });
}
