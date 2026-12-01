import type { ContributionCalendar } from "./types";

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];

export function parseContributionCalendar(html: string): ContributionCalendar {
    const heading = html.match(/<h2\b[^>]*id="js-contribution-activity-description"[^>]*>([\s\S]*?)<\/h2>/)?.[1];
    const total = heading?.replace(/<[^>]+>/g, "").match(/([\d,]+)\s+contributions?/i)?.[1];
    if (!total) throw new Error("GitHub contribution summary unavailable.");
    const counts = new Map<string, number>();
    for (const match of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)) {
        const id = attribute(match[1], "for");
        const label = match[2].replace(/<[^>]+>/g, "").trim();
        const amount = label.match(/^(No|[\d,]+) contributions?\b/i)?.[1];
        if (id && amount) counts.set(id, amount.toLowerCase() === "no" ? 0 : Number(amount.replaceAll(",", "")));
    }
    const byDate = new Map<string, { date: string; count: number; level: number }>();
    for (const match of html.matchAll(/<td\b[^>]*\bdata-date="[^>]*>/g)) {
        const tag = match[0], date = attribute(tag, "data-date"), id = attribute(tag, "id");
        const level = Number(attribute(tag, "data-level"));
        const count = id ? counts.get(id) : undefined;
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date || count === undefined || !Number.isInteger(level) || level < 0 || level > 4) {
            throw new Error("Incomplete GitHub contribution calendar.");
        }
        byDate.set(date, { date, count, level });
    }
    const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    if (!days.length || days.some((day, index) => index > 0 && Date.parse(day.date) - Date.parse(days[index - 1].date) !== 86400000)) {
        throw new Error("Incomplete GitHub contribution calendar.");
    }
    return { total: Number(total.replaceAll(",", "")), days, fetchedAt: new Date().toISOString() };
}

export async function loadPublicContributions(username: string, signal: AbortSignal): Promise<ContributionCalendar> {
    // Anonymous public profile data only. Never send the API token or owner cookies here.
    const response = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
        headers: { Accept: "text/html", "Accept-Language": "en" },
        signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]), cache: "no-store", redirect: "error",
    });
    if (!response.ok) throw new Error("GitHub contribution calendar unavailable.");
    const html = await response.text();
    if (html.length > 1000000) throw new Error("Unexpected contribution response size.");
    const calendar = parseContributionCalendar(html);
    if (calendar.days.length < 300) throw new Error("GitHub contribution year is incomplete.");
    return calendar;
}

export function contributionWeeks(calendar: ContributionCalendar) {
    const first = new Date(calendar.days[0].date + "T00:00:00Z");
    first.setUTCDate(first.getUTCDate() - first.getUTCDay());
    const last = new Date(calendar.days.at(-1)!.date + "T00:00:00Z");
    const weeks = Math.ceil((last.getTime() - first.getTime() + 86400000) / (7 * 86400000));
    const reported = new Map(calendar.days.map((day) => [day.date, day]));
    return Array.from({ length: weeks }, (_, week) => Array.from({ length: 7 }, (_, weekday) => {
        const date = new Date(first.getTime() + (week * 7 + weekday) * 86400000).toISOString().slice(0, 10);
        return reported.get(date) ?? { date, count: null, level: 0 };
    }));
}
