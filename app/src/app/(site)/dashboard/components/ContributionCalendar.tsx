import { contributionWeeks } from "@/lib/dashboard/contributions";
import type { ContributionCalendar as Calendar } from "@/lib/dashboard/types";

export function ContributionCalendar({ calendar, login }: { calendar: Calendar; login: string }) {
    const weeks = contributionWeeks(calendar);
    const size = 10, step = 13, left = 32, top = 20;
    const labels = weeks.flatMap((week, index) => {
        const first = week.find((day) => day.date.endsWith("-01")) ?? (index === 0 ? week[0] : null);
        return first ? [{ index, label: new Date(first.date).toLocaleDateString("en", { month: "short", timeZone: "UTC" }) }] : [];
    });
    const months = labels.filter((month, index) => index !== 0 || !labels[1] || labels[1].index - month.index >= 3);
    return <>
        <div className="analytics-card-head">
            <h2>Contributions</h2>
            <a className="analytics-count" href={`https://github.com/${encodeURIComponent(login)}`} target="_blank" rel="noopener noreferrer">{calendar.total.toLocaleString()} in the last year ↗</a>
        </div>
        <div className="dashboard-calendar-scroll" role="region" aria-label="Year of GitHub contributions, scroll horizontally on smaller screens" tabIndex={0}>
            <svg className="dashboard-calendar" viewBox={`0 0 ${left + weeks.length * step + 14} 116`} role="img" aria-label={`${calendar.total.toLocaleString()} contributions on the public GitHub profile in the last year`}>
                {months.map((month) => <text key={month.index} x={left + month.index * step} y={11}>{month.label}</text>)}
                {[[1, "Mon"], [3, "Wed"], [5, "Fri"]].map(([day, name]) => <text key={name} x={0} y={top + Number(day) * step + 8}>{name}</text>)}
                {weeks.flatMap((week, x) => week.map((day, y) => <rect key={day.date} x={left + x * step} y={top + y * step} width={size} height={size} rx={2} data-level={day.level} opacity={day.count === null ? .25 : 1}>
                    <title>{day.count === null ? `${day.date}: outside the reported range` : `${day.date}: ${day.count.toLocaleString()} ${day.count === 1 ? "contribution" : "contributions"}`}</title>
                </rect>))}
            </svg>
        </div>
        <div className="dashboard-calendar-footer">
            <span className="dashboard-calendar-legend">Less {Array.from({ length: 5 }, (_, level) => <i key={level} data-level={level} aria-hidden="true" />)} More</span>
        </div>
    </>;
}
