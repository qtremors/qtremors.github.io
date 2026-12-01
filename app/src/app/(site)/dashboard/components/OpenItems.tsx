"use client";

import { useState } from "react";
import { CircleDot, GitPullRequest, Search } from "lucide-react";
import type { DashboardData } from "@/lib/dashboard/types";
import { day } from "../format";

const KINDS = [{ id: "all", label: "All" }, { id: "issue", label: "Issues" }, { id: "pr", label: "PRs" }] as const;

/** Open issues and pull requests across repositories, most recently updated first. */
export function OpenItems({ data }: { data: DashboardData }) {
    const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
    const [query, setQuery] = useState("");
    const needle = query.toLowerCase().trim();
    const items = (data.openItems ?? [])
        .filter((item) => (kind === "all" || item.kind === kind) && (!needle || `${item.repo} #${item.number} ${item.title} ${item.author} ${item.labels.join(" ")}`.toLowerCase().includes(needle)))
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const incomplete = data.openItems === undefined || data.repos.some((item) => item.issues === null || item.prs === null);

    return <section className="analytics-panel" aria-labelledby="open-items-title">
        <div className="analytics-card-head">
            <h2 id="open-items-title">Open Issues and PRs</h2>
            <span className="analytics-count">{items.length}</span>
        </div>
        <div className="analytics-filters">
            <label className="analytics-search"><Search size={15} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an issue or PR" aria-label="Find an issue or pull request" /></label>
            <div className="analytics-segment" role="group" aria-label="Type">
                {KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
            </div>
        </div>
        {items.length ? <ol className="analytics-list">{items.map((item) => {
            const Icon = item.kind === "pr" ? GitPullRequest : CircleDot;
            return <li key={item.id}><a href={item.url} target="_blank" rel="noopener noreferrer">
                <Icon size={16} aria-hidden="true" className="analytics-list-icon analytics-open" />
                <span className="analytics-list-copy">
                    <strong>{item.title}</strong>
                    <span>{item.repo} #{item.number} · {item.author}{item.comments ? ` · ${item.comments} ${item.comments === 1 ? "comment" : "comments"}` : ""}</span>
                    {!!item.labels.length && <span className="analytics-labels">{item.labels.map((label) => <i key={label}>{label}</i>)}</span>}
                </span>
                <time className="analytics-list-time" dateTime={item.updatedAt}>{day(item.updatedAt)}</time>
            </a></li>;
        })}</ol> : <p className="analytics-empty">{needle || kind !== "all" ? "Nothing matches." : "Nothing open."}</p>}
        {incomplete && <p className="analytics-footnote">Some repositories could not be checked. They are retried on the next refresh.</p>}
    </section>;
}
