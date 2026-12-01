"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildTrend, type TrendMetric, type TrendRange } from "@/lib/dashboard/trends";
import type { RepositoryHistory } from "@/lib/dashboard/daily";
import { RepoIcon } from "./RepoIcon";
import { calendarDay } from "../format";

const METRICS: Array<{ id: TrendMetric; label: string; title: string; none: string }> = [
    { id: "downloads", label: "Downloads", title: "Downloads Gained", none: "No new downloads in this range." },
    { id: "stars", label: "Stars", title: "Stars Gained", none: "No new stars in this range." },
    { id: "views", label: "Views", title: "Daily Views", none: "No views in this range." },
];
const RANGES: Array<{ id: TrendRange; label: string }> = [
    { id: 7, label: "7D" }, { id: 30, label: "30D" }, { id: 90, label: "90D" }, { id: 0, label: "All" },
];
const MAX_LINES = 6; // fixed categorical slots; the rest are summed into the tiles, not drawn
const HEIGHT = 260;
const PAD = { top: 12, right: 16, bottom: 26, left: 44 };

const number = (v: number) => v.toLocaleString();
const shortDate = calendarDay;

/**
 * Change over time per app: one line per repository (top six by the chosen metric), one
 * y-axis, crosshair tooltip with every value. Downloads and stars show what was gained
 * since the start of the range, so a small app's growth is as visible as a big app's.
 * Colors follow the repository, not its rank, so switching metric or range never repaints.
 */
export function TrendChart({ history, colorFor }: { history: RepositoryHistory; colorFor: (repo: string) => number }) {
    // Open on downloads once two days are saved; until then, views (GitHub keeps 14 days).
    const [metric, setMetric] = useState<TrendMetric>(() =>
        new Set(Object.values(history.daily).flat().map((row) => row.date)).size >= 2 || !Object.keys(history.traffic).length ? "downloads" : "views");
    const [range, setRange] = useState<TrendRange>(30);
    const [hidden, setHidden] = useState<Set<string>>(new Set());
    const [hover, setHover] = useState<number | null>(null);
    const [width, setWidth] = useState(720);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = box.current;
        if (!element) return;
        const measure = () => setWidth(Math.max(280, Math.round(element.clientWidth || 720)));
        // Older browsers (and test environments) lack ResizeObserver; window resizes still apply.
        if (typeof ResizeObserver === "undefined") {
            measure();
            window.addEventListener("resize", measure);
            return () => window.removeEventListener("resize", measure);
        }
        const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const trend = useMemo(() => {
        const built = buildTrend(history, metric, range);
        // Running totals become "gained since the first known day in the range".
        const all = metric === "views" ? built : {
            ...built,
            series: built.series.map((s) => {
                const base = s.values.find((v) => v !== null) ?? 0;
                return { ...s, values: s.values.map((v) => (v === null ? null : v - base)) };
            }),
        };
        // Gains rank by their latest value; daily views rank by their total in the range.
        const weight = (values: Array<number | null>) => metric === "views"
            ? values.reduce<number>((sum, v) => sum + (v ?? 0), 0)
            : [...values].reverse().find((v) => v !== null) ?? 0;
        const top = [...all.series].filter((s) => weight(s.values) > 0)
            .sort((a, b) => weight(b.values) - weight(a.values) || a.name.localeCompare(b.name)).slice(0, MAX_LINES);
        return { ...all, series: top };
    }, [history, metric, range]);

    // Lines drawn together never share a color: each keeps its page-wide slot when free,
    // otherwise takes the first free slot.
    const slotFor = useMemo(() => {
        const taken = new Set<number>();
        const slots = new Map<string, number>();
        for (const s of trend.series) {
            let slot = colorFor(s.name);
            if (taken.has(slot)) slot = [1, 2, 3, 4, 5, 6, 7, 8].find((n) => !taken.has(n)) ?? slot;
            taken.add(slot);
            slots.set(s.name, slot);
        }
        return (name: string) => slots.get(name) ?? colorFor(name);
    }, [trend.series, colorFor]);

    const shown = trend.series.filter((s) => !hidden.has(s.name));
    const values = shown.flatMap((s) => s.values.filter((v): v is number => v !== null));
    const rawMax = values.length ? Math.max(...values) : 0;
    const rawMin = values.length ? Math.min(...values) : 0;
    const yMin = Math.min(0, rawMin);
    const yMax = Math.max(yMin + 1, Math.ceil(rawMax * 1.05));
    const plotW = width - PAD.left - PAD.right;
    const plotH = HEIGHT - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (trend.dates.length <= 1 ? plotW / 2 : (i / (trend.dates.length - 1)) * plotW);
    const y = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;
    const ticks = Array.from({ length: 4 }, (_, i) => yMin + ((yMax - yMin) * i) / 3);
    const xLabels = trend.dates.length ? [0, Math.floor((trend.dates.length - 1) / 2), trend.dates.length - 1] : [];

    const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const px = ((event.clientX - rect.left) / rect.width) * width;
        if (trend.dates.length === 0) return;
        const i = Math.round(((px - PAD.left) / plotW) * (trend.dates.length - 1));
        setHover(Math.min(trend.dates.length - 1, Math.max(0, i)));
    };

    const current = METRICS.find((m) => m.id === metric)!;
    // A shorter range can leave an old hover index past the end.
    const hoverAt = hover !== null && hover < trend.dates.length ? hover : null;
    const enoughHistory = trend.dates.length >= 2 && trend.series.length > 0;

    return (
        <section id="trends" className="analytics-trend" aria-labelledby="trend-title">
            <div className="analytics-card-head">
                <h2 id="trend-title">{current.title}</h2>
                <div className="analytics-controls">
                    <div className="analytics-segment" role="group" aria-label="Metric">
                        {METRICS.map((m) => <button key={m.id} type="button" aria-pressed={metric === m.id} onClick={() => setMetric(m.id)}>{m.label}</button>)}
                    </div>
                    <div className="analytics-segment" role="group" aria-label="Range">
                        {RANGES.map((r) => <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)}>{r.label}</button>)}
                    </div>
                </div>
            </div>

            <ul className="analytics-legend" aria-label="Repositories in the chart">
                {trend.series.map((s) => (
                    <li key={s.name}>
                        <button type="button" aria-pressed={!hidden.has(s.name)} onClick={() => setHidden((h) => { const n = new Set(h); if (n.has(s.name)) n.delete(s.name); else n.add(s.name); return n; })}>
                            <i className="analytics-line-key" style={{ background: `var(--series-${slotFor(s.name)})` }} aria-hidden="true" /><RepoIcon name={s.name} slot={slotFor(s.name)} size={18} />{s.name}
                        </button>
                    </li>
                ))}
            </ul>

            <div className="analytics-plot" ref={box}>
                {!enoughHistory ? (
                    <p className="analytics-empty">
                        {trend.dates.length === 0
                            ? "No saved history for this metric yet. It fills in with each daily refresh."
                            : trend.dates.length === 1
                                ? `History starts ${shortDate(trend.dates[0])}. Lines appear after the next daily refresh.`
                                : current.none}
                    </p>
                ) : (
                    <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img"
                        aria-label={`${current.title} per repository over ${trend.dates.length} days`}
                        onPointerDown={onMove} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
                        {ticks.map((t) => (
                            <g key={t}>
                                <line className="analytics-grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
                                <text className="analytics-axis" x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{Math.round(t).toLocaleString("en", { notation: "compact" })}</text>
                            </g>
                        ))}
                        {xLabels.map((i) => (
                            <text key={i} className="analytics-axis" x={x(i)} y={HEIGHT - 6} textAnchor={i === 0 ? "start" : i === trend.dates.length - 1 ? "end" : "middle"}>{shortDate(trend.dates[i])}</text>
                        ))}
                        {shown.map((s) => {
                            const d = s.values.map((v, i) => (v === null ? null : `${x(i)},${y(v)}`)).filter(Boolean).join(" L");
                            return d ? <path key={s.name} d={`M${d}`} fill="none" stroke={`var(--series-${slotFor(s.name)})`} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /> : null;
                        })}
                        {hoverAt !== null && (
                            <g>
                                <line className="analytics-crosshair" x1={x(hoverAt)} x2={x(hoverAt)} y1={PAD.top} y2={PAD.top + plotH} />
                                {shown.map((s) => s.values[hoverAt] === null ? null : (
                                    <circle key={s.name} cx={x(hoverAt)} cy={y(s.values[hoverAt]!)} r={4} fill={`var(--series-${slotFor(s.name)})`} className="analytics-dot" />
                                ))}
                            </g>
                        )}
                    </svg>
                )}
                {hoverAt !== null && enoughHistory && (
                    <div className="analytics-tooltip" style={{ left: Math.min(Math.max(x(hoverAt), 90), width - 90) }} role="status">
                        <strong>{shortDate(trend.dates[hoverAt])}</strong>
                        {[...shown].sort((a, b) => (b.values[hoverAt] ?? -1) - (a.values[hoverAt] ?? -1)).map((s) => (
                            <span key={s.name}><i style={{ background: `var(--series-${slotFor(s.name)})` }} aria-hidden="true" />{s.name}<b>{s.values[hoverAt] === null ? "–" : `${metric === "views" ? "" : "+"}${number(s.values[hoverAt]!)}`}</b></span>
                        ))}
                    </div>
                )}
            </div>
            <p className="analytics-footnote">Top {MAX_LINES} repositories. {metric === "views" ? "Page views per day, from GitHub traffic." : "Counted once a day."}</p>
        </section>
    );
}

/** A tiny line for table rows. */
export function Sparkline({ values, color }: { values: number[]; color: number }) {
    if (values.length < 2) return <span className="analytics-spark-empty" aria-hidden="true">–</span>;
    const w = 84, h = 22, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    const points = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - min) / span) * (h - 4)}`).join(" ");
    return <svg className="analytics-spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><polyline points={points} fill="none" stroke={`var(--series-${color})`} strokeWidth={1.75} strokeLinejoin="round" /></svg>;
}
