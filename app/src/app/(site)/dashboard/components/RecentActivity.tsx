import { CircleDot, Download, GitPullRequest, MessageSquare, Star, Tag } from "lucide-react";
import type { DashboardData, DashboardRecentEvent } from "@/lib/dashboard/types";
import { day, dayTime } from "../format";

const icons = { downloads: Download, stars: Star, issue: CircleDot, pr: GitPullRequest, comment: MessageSquare, release: Tag, discussion: MessageSquare };

/**
 * When an event happened, as precisely as it is known. GitHub events (releases, issues) carry
 * their real time. Counted changes (downloads, stars) are only known between two refreshes,
 * so they show that period instead of pretending it all happened at the moment of counting.
 */
function when(event: DashboardRecentEvent): { label: string | null; text: string; title: string } {
    if (event.source === "observed" && event.since) {
        const from = day(event.since), to = day(event.occurredAt);
        return {
            label: "Counted",
            text: from === to ? to : `${from} – ${to}`,
            title: `Counted between ${dayTime(event.since)} and ${dayTime(event.occurredAt)}`,
        };
    }
    return { label: null, text: dayTime(event.occurredAt), title: dayTime(event.occurredAt) };
}

/** The five newest updates across all repositories. */
export function RecentActivity({ data }: { data: DashboardData }) {
    const events = [...(data.recentEvents ?? [])].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || a.id.localeCompare(b.id)).slice(0, 5);
    return <section className="analytics-panel" aria-labelledby="recents-title">
        <div className="analytics-card-head"><h2 id="recents-title">Recent Activity</h2></div>
        {events.length ? <ol className="analytics-list">{events.map((event) => {
            const Icon = icons[event.kind];
            const time = when(event);
            return <li key={event.id}><a href={event.url} target="_blank" rel="noopener noreferrer">
                <Icon size={16} aria-hidden="true" className="analytics-list-icon" />
                <span className="analytics-list-copy"><strong>{event.title}</strong><span>{event.repo} · {event.detail}</span></span>
                <span className="analytics-list-time" title={time.title}>{time.label && <small>{time.label}</small>}<time dateTime={event.occurredAt}>{time.text}</time></span>
            </a></li>;
        })}</ol> : <p className="analytics-empty">New activity will appear after the next daily refresh.</p>}
        <p className="analytics-footnote">Downloads and stars are counted once a day, so they show a date range.{data.activityAvailable === false ? " Some activity feeds are unavailable; showing recorded updates." : ""}</p>
    </section>;
}
