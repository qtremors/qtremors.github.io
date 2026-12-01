"use client";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { filterRepositories } from "@/lib/dashboard/analytics";
import { changeOver, trafficTotals } from "@/lib/dashboard/trends";
import type { DashboardRepo } from "@/lib/dashboard/types";
import type { RepositoryHistory } from "@/lib/dashboard/daily";
import { Sparkline } from "./TrendChart";
import { RepoIcon } from "./RepoIcon";

type Sort = "downloads" | "downloads30" | "latestDownloads" | "stars" | "stars30" | "forks" | "views" | "issues" | "pushedAt" | "name";

const SORTS: Array<{ id: Sort; label: string }> = [
    { id: "downloads", label: "Downloads" }, { id: "downloads30", label: "Downloads gained" },
    { id: "latestDownloads", label: "Latest release downloads" }, { id: "stars", label: "Stars" },
    { id: "stars30", label: "Stars gained" }, { id: "forks", label: "Forks" }, { id: "views", label: "Views" },
    { id: "issues", label: "Open issues" }, { id: "pushedAt", label: "Recently pushed" }, { id: "name", label: "Name A to Z" },
];

const fmt = (v: number | null | undefined) => (v === null || v === undefined ? "–" : v.toLocaleString());
const delta = (v: number | null) => (v === null ? "" : v > 0 ? `+${v.toLocaleString()}` : v.toLocaleString());

interface Row {
    repo: DashboardRepo;
    downloads30: number | null;
    stars30: number | null;
    views: number | null;
    spark: number[];
}

/**
 * Every repository with its key numbers, sortable and searchable. Rows become cards on
 * phones. Selecting a row opens its star history and per-release downloads below.
 */
export function AppLeaderboard({ repos, history, isAdmin, colorFor, changeLabel, onSelect }: {
    repos: DashboardRepo[]; history: RepositoryHistory; isAdmin: boolean;
    colorFor: (repo: string) => number; changeLabel: string; onSelect: (repo: string) => void;
}) {
    const [query, setQuery] = useState("");
    const [language, setLanguage] = useState("");
    const [type, setType] = useState("source");
    const [sort, setSort] = useState<Sort>("downloads");
    const [limit, setLimit] = useState(15);

    const rows: Row[] = useMemo(() => repos.map((repo) => {
        const daily = history.daily[repo.name];
        return {
            repo,
            downloads30: changeOver(daily, "downloads"),
            stars30: changeOver(daily, "stars"),
            views: trafficTotals(history.traffic[repo.name])?.views ?? null,
            spark: (daily ?? []).slice(-30).map((d) => d.downloads ?? d.stars),
        };
    }), [repos, history]);

    const shown = useMemo(() => {
        const allowed = new Set(filterRepositories(repos, query, language, type).map((r) => r.name));
        const value = (row: Row): number => {
            switch (sort) {
                case "downloads30": return row.downloads30 ?? -1;
                case "stars30": return row.stars30 ?? -1;
                case "views": return row.views ?? -1;
                case "pushedAt": return Date.parse(row.repo.pushedAt) || 0;
                case "name": return 0;
                default: return row.repo[sort] ?? -1;
            }
        };
        return rows.filter((row) => allowed.has(row.repo.name))
            .sort((a, b) => (sort === "name" ? a.repo.name.localeCompare(b.repo.name) : value(b) - value(a) || a.repo.name.localeCompare(b.repo.name)));
    }, [rows, repos, query, language, type, sort]);

    const languages = [...new Set(repos.map((r) => r.language).filter(Boolean))].sort();

    return (
        <section className="analytics-board" aria-labelledby="board-title">
            <div className="analytics-card-head">
                <h2 id="board-title">Repositories</h2>
                <span className="analytics-count">{shown.length} of {repos.length}</span>
            </div>
            <div className="analytics-filters">
                <label className="analytics-search"><Search size={15} aria-hidden="true" /><input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(15); }} placeholder="Find a repository" aria-label="Find a repository" /></label>
                <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Repository type">
                    <option value="source">Original projects</option><option value="all">All repositories</option><option value="fork">Forks</option><option value="archived">Archived</option>{isAdmin && <option value="private">Private</option>}
                </select>
                <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language"><option value="">All languages</option>{languages.map((l) => <option key={l}>{l}</option>)}</select>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">{SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
            </div>

            <div className="analytics-table-wrap" role="region" aria-label="Repositories table" tabIndex={0}>
                <table className="analytics-table">
                    <thead>
                        <tr>
                            <th scope="col">Repository</th><th scope="col">Downloads</th><th scope="col">{changeLabel}</th><th scope="col">Latest release</th>
                            <th scope="col">Stars</th><th scope="col">Forks</th><th scope="col">Views (14 Days)</th><th scope="col">Issues</th><th scope="col">Trend</th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.slice(0, limit).map(({ repo, downloads30, stars30, views, spark }) => (
                            <tr key={repo.id}>
                                <th scope="row" data-label="Repository">
                                    <button type="button" className="analytics-repo" onClick={() => onSelect(repo.name)}>
                                        <RepoIcon name={repo.name} slot={colorFor(repo.name)} />{repo.name}
                                    </button>
                                    <a href={repo.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${repo.name} on GitHub`}><ArrowUpRight size={13} /></a>
                                    {(repo.private || repo.archived || repo.fork) && <small>{[repo.private && "Private", repo.archived && "Archived", repo.fork && "Fork"].filter(Boolean).join(" · ")}</small>}
                                </th>
                                <td data-label="Downloads">{repo.releaseCount === 0 ? "–" : fmt(repo.downloads)}</td>
                                <td data-label={changeLabel} className={downloads30 ? "analytics-up" : undefined}>{delta(downloads30) || "–"}</td>
                                <td data-label="Latest release">{repo.latest ? <><a href={repo.latest.url} target="_blank" rel="noopener noreferrer">{repo.latest.tag}</a> <span>{fmt(repo.latestDownloads)}</span></> : "–"}</td>
                                <td data-label="Stars">{fmt(repo.stars)}{stars30 ? <span className="analytics-up"> {delta(stars30)}</span> : null}</td>
                                <td data-label="Forks">{fmt(repo.forks)}</td>
                                <td data-label="Views (14 Days)">{fmt(views)}</td>
                                <td data-label="Issues">{fmt(repo.issues)}</td>
                                <td data-label="Trend"><Sparkline values={spark} color={colorFor(repo.name)} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {shown.length === 0 && <p className="analytics-empty">No repositories match these filters.</p>}
            {shown.length > limit && <button type="button" className="personal-button analytics-more" onClick={() => setLimit((l) => l + 15)}>Show {Math.min(15, shown.length - limit)} more</button>}
        </section>
    );
}
