"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { DashboardData, DashboardRepo, StarHistory } from "@/lib/dashboard/types";
import { RepoIcon } from "./RepoIcon";
import { calendarDay, day } from "../format";

const fmt = (value: number | null) => (value === null ? "–" : value.toLocaleString());
const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Stars added per week, from GitHub's stargazer history. */
function StarHistoryChart({ repo, privateView, color }: { repo: DashboardRepo; privateView: boolean; color: number }) {
    const [result, setResult] = useState<{ data: StarHistory; stale: boolean } | null>(null);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [metric, setMetric] = useState<"total" | "count">("total");
    useEffect(() => {
        const controller = new AbortController();
        void fetch(`/api/dashboard/stars?repo=${encodeURIComponent(repo.name)}&private=${Number(privateView)}`, { signal: controller.signal, cache: "no-store" })
            .then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error || "Could not load star history."); if (!controller.signal.aborted) { setResult(body); setError(""); } })
            .catch((failure) => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Could not load star history."); });
        return () => controller.abort();
    }, [repo.name, repo.stars, privateView, attempt]);

    const points = result?.data.weeks ?? [];
    const maximum = Math.max(...points.map((point) => point[metric]), 1);
    const start = points.length ? Date.parse(points[0].date) : 0;
    const end = points.length ? Date.parse(points.at(-1)!.date) : 1;
    const W = 600, H = 200, L = 36, R = 8, T = 10, B = 24;
    const x = (value: string) => (points.length === 1 ? (L + W - R) / 2 : L + ((Date.parse(value) - start) / Math.max(end - start, 1)) * (W - L - R));
    const y = (value: number) => T + (H - T - B) - (value / maximum) * (H - T - B);
    const path = points.map((point, index) => `${index ? "L" : "M"}${x(point.date)},${y(point[metric])}`).join(" ");

    return <div className="analytics-subpanel">
        <div className="analytics-card-head">
            <h3>Star History</h3>
            <div className="analytics-segment" role="group" aria-label="Star history metric">
                <button type="button" aria-pressed={metric === "total"} onClick={() => setMetric("total")}>Total</button>
                <button type="button" aria-pressed={metric === "count"} onClick={() => setMetric("count")}>Weekly</button>
            </div>
        </div>
        {error ? <div className="analytics-empty" role="alert"><p>{error}</p><button className="personal-button" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Try Again</button></div>
            : !result ? <p className="analytics-empty" role="status">Loading…</p>
            : points.length ? <svg className="analytics-star-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${repo.name}: ${points.at(-1)!.total} stars added over ${points.length} weeks`}>
                {[0, 0.5, 1].map((f) => <g key={f}><line className="analytics-grid" x1={L} x2={W - R} y1={y(maximum * f)} y2={y(maximum * f)} /><text className="analytics-axis" x={L - 6} y={y(maximum * f) + 4} textAnchor="end">{Math.round(maximum * f).toLocaleString()}</text></g>)}
                <text className="analytics-axis" x={L} y={H - 6}>{calendarDay(points[0].date)}</text>
                <text className="analytics-axis" x={W - R} y={H - 6} textAnchor="end">{calendarDay(points.at(-1)!.date)}</text>
                <path d={path} fill="none" stroke={`var(--series-${color})`} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {points.map((point) => <circle key={point.date} cx={x(point.date)} cy={y(point[metric])} r={3} fill={`var(--series-${color})`}><title>{`Week of ${calendarDay(point.date)}: +${point.count}, ${point.total} total`}</title></circle>)}
            </svg>
            : <p className="analytics-empty">No stars yet.</p>}
        {result?.stale && <p className="analytics-footnote">Showing saved history while GitHub is unavailable.</p>}
    </div>;
}

/** Downloads for every release, oldest first. Each bar opens its release. */
function ReleaseDownloads({ repo, data, color }: { repo: DashboardRepo; data: DashboardData; color: number }) {
    const releases = data.releases.filter((release) => release.repo === repo.name).sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt));
    const maximum = Math.max(...releases.map((release) => release.downloads), 1);
    // Oldest first, but open scrolled to the newest releases.
    const strip = useRef<HTMLDivElement>(null);
    useEffect(() => { if (strip.current) strip.current.scrollLeft = strip.current.scrollWidth; }, [repo.name]);
    return <div className="analytics-subpanel">
        <div className="analytics-card-head">
            <h3>Downloads by Release</h3>
            <span className="analytics-count">{releases.length} {releases.length === 1 ? "release" : "releases"}</span>
        </div>
        {releases.length ? <div ref={strip} className="analytics-releases" role="region" aria-label={`${repo.name} downloads per release`} tabIndex={0}>
            {releases.map((release) => <a key={release.id} href={release.url} {...external} className="analytics-release" title={`${release.tag}: ${release.downloads.toLocaleString()} downloads, ${day(release.publishedAt)}`}>
                <strong>{release.downloads.toLocaleString()}</strong>
                <span className="analytics-release-bar" style={{ height: `${Math.max(2, (release.downloads / maximum) * 140)}px`, background: `var(--series-${color})` }} />
                <span className="analytics-release-tag">{release.tag}{release.prerelease ? "*" : ""}</span>
                <small>{day(release.publishedAt)}</small>
            </a>)}
        </div> : <p className="analytics-empty">{repo.releaseCount === null ? "Release data is unavailable." : "No releases."}</p>}
        {releases.some((release) => release.prerelease) && <p className="analytics-footnote">* Prerelease</p>}
    </div>;
}

export function RepositoryInsights({ data, selected, onSelect, colorFor }: { data: DashboardData; selected: string; onSelect: (name: string) => void; colorFor: (repo: string) => number }) {
    const repo = data.repos.find((item) => item.name === selected) ?? [...data.repos].sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0) || b.stars - a.stars || a.name.localeCompare(b.name))[0];
    if (!repo) return null;
    const color = colorFor(repo.name);
    const metrics = [
        { label: "Stars", value: repo.stars, href: repo.url + "/stargazers" },
        { label: "Forks", value: repo.forks, href: repo.url + "/forks" },
        { label: "Downloads", value: repo.releaseCount === 0 ? null : repo.downloads, href: repo.url + "/releases" },
        { label: repo.latest ? `Latest (${repo.latest.tag})` : "Latest Release", value: repo.latest ? repo.latestDownloads : null, href: repo.latest?.url ?? repo.url + "/releases" },
    ];
    return <section id="repository-insights" className="analytics-insights" aria-labelledby="insights-title">
        <div className="analytics-card-head">
            <h2 id="insights-title" className="analytics-insights-title">
                <RepoIcon name={repo.name} slot={color} size={28} />
                <a href={repo.url} {...external}>{repo.name}<ArrowUpRight size={16} aria-hidden="true" /></a>
            </h2>
            <select className="analytics-select" value={repo.name} onChange={(event) => onSelect(event.target.value)} aria-label="Choose a repository">
                {[...data.repos].sort((a, b) => a.name.localeCompare(b.name)).map((item) => <option key={item.id} value={item.name}>{item.name}{item.private ? " (private)" : ""}</option>)}
            </select>
        </div>
        <div className="analytics-tiles analytics-tiles-small">
            {metrics.map((item) => <a key={item.label} href={item.href} {...external} className="analytics-tile"><span>{item.label}</span><strong>{fmt(item.value)}</strong></a>)}
        </div>
        <div className="analytics-pair">
            <StarHistoryChart key={`${data.authenticated}:${repo.id}`} repo={repo} privateView={data.authenticated} color={color} />
            <ReleaseDownloads repo={repo} data={data} color={color} />
        </div>
    </section>;
}
