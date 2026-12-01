/**
 * Pure analytics over saved per-repository history (see daily.ts). No I/O, so it is easy to
 * test and safe to run in the browser.
 */
import type { RepositoryHistory } from "./daily";

export type TrendMetric = "downloads" | "stars" | "views";
/** Window in days; 0 means all saved history. The dashboard offers 7, 30, 90 and all. */
export type TrendRange = number;

export interface TrendSeries { name: string; values: Array<number | null> }
export interface TrendData { dates: string[]; series: TrendSeries[]; total: Array<number | null> }

const DAY = 86400000;
const dayString = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Every calendar day from `from` to `to` inclusive (YYYY-MM-DD). */
export function dayRange(from: string, to: string): string[] {
    const days: string[] = [];
    for (let t = Date.parse(from + "T00:00:00Z"); t <= Date.parse(to + "T00:00:00Z"); t += DAY) days.push(dayString(t));
    return days;
}

/** Value of a cumulative metric on each day, carrying the last saved value over days with no save. */
function cumulative(rows: Array<{ date: string; downloads: number | null; stars: number }>, metric: "downloads" | "stars", days: string[]): Array<number | null> {
    const byDate = new Map(rows.map((row) => [row.date, metric === "downloads" ? row.downloads : row.stars]));
    let last: number | null = null;
    // Start from the latest value saved before the window, if any.
    for (const row of rows) if (row.date < days[0]) last = (metric === "downloads" ? row.downloads : row.stars) ?? last;
    return days.map((day) => {
        const value = byDate.get(day);
        if (value !== undefined && value !== null) last = value;
        return last;
    });
}

/**
 * Builds one line per repository plus a total. Downloads and stars are running totals;
 * views are per-day counts (missing days count as 0 once traffic is being recorded).
 */
export function buildTrend(history: RepositoryHistory, metric: TrendMetric, range: TrendRange, repositories?: string[], today = dayString(Date.now())): TrendData {
    const source = metric === "views" ? history.traffic : history.daily;
    const names = (repositories ?? Object.keys(source)).filter((name) => source[name]?.length);
    const firstSaved = names.flatMap((name) => source[name].map((row) => row.date)).sort()[0];
    if (!firstSaved) return { dates: [], series: [], total: [] };
    const start = range === 0 ? firstSaved : [firstSaved, dayString(Date.parse(today + "T00:00:00Z") - (range - 1) * DAY)].sort().at(-1)!;
    const days = dayRange(start, today);

    const series: TrendSeries[] = names.map((name) => {
        if (metric === "views") {
            const byDate = new Map(history.traffic[name].map((row) => [row.date, row.views]));
            const first = history.traffic[name][0].date;
            return { name, values: days.map((day) => (day < first ? null : byDate.get(day) ?? 0)) };
        }
        return { name, values: cumulative(history.daily[name], metric, days) };
    });
    const total = days.map((_, i) => {
        const known = series.map((s) => s.values[i]).filter((v): v is number => v !== null);
        return known.length ? known.reduce((a, b) => a + b, 0) : null;
    });
    return { dates: days, series, total };
}

/** Change in a cumulative metric over the last `days` days, or null without enough history. */
export function changeOver(rows: Array<{ date: string; downloads: number | null; stars: number; forks: number }> | undefined, metric: "downloads" | "stars" | "forks", days = 30, today = dayString(Date.now())): number | null {
    if (!rows?.length) return null;
    const cutoff = dayString(Date.parse(today + "T00:00:00Z") - days * DAY);
    const latest = rows[rows.length - 1][metric];
    // The closest saved day on or before the cutoff, else the earliest saved day.
    const before = [...rows].reverse().find((row) => row.date <= cutoff) ?? rows[0];
    if (before === rows[rows.length - 1]) return null; // only one saved day: no change yet
    const start = before[metric];
    return latest === null || start === null ? null : latest - start;
}

/** Views and clones over the last 14 days (GitHub's own traffic window). */
export function trafficTotals(rows: RepositoryHistory["traffic"][string] | undefined, days = 14, today = dayString(Date.now())) {
    if (!rows?.length) return null;
    const cutoff = dayString(Date.parse(today + "T00:00:00Z") - (days - 1) * DAY);
    const recent = rows.filter((row) => row.date >= cutoff);
    return {
        views: recent.reduce((s, r) => s + r.views, 0), viewUniques: recent.reduce((s, r) => s + r.viewUniques, 0),
        clones: recent.reduce((s, r) => s + r.clones, 0), cloneUniques: recent.reduce((s, r) => s + r.cloneUniques, 0),
    };
}

/**
 * Whether saved history covers the full change window. When it starts later, changes are
 * only "since" that first day, and labels must say so rather than claim 30 days.
 */
export function coversWindow(history: RepositoryHistory, days = 30, today = dayString(Date.now())): boolean {
    const start = historyStart(history);
    return !!start && start <= dayString(Date.parse(today + "T00:00:00Z") - days * DAY);
}

/** The date of the earliest saved day across all repositories, for "since" labels. */
export function historyStart(history: RepositoryHistory): string | null {
    return Object.values(history.daily).flat().map((row) => row.date).sort()[0] ?? null;
}
