"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleDot, Download, Eye, GitFork, RefreshCw, Star, Copy as CloneIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { summarize } from "@/lib/dashboard/analytics";
import { changeOver, coversWindow, historyStart, trafficTotals } from "@/lib/dashboard/trends";
import { ago, calendarDay } from "./format";
import type { DashboardData } from "@/lib/dashboard/types";
import type { RepositoryHistory } from "@/lib/dashboard/daily";
import { TrendChart } from "./components/TrendChart";
import { AppLeaderboard } from "./components/AppLeaderboard";
import { RepositoryInsights } from "./components/RepositoryInsights";
import { OpenItems } from "./components/OpenItems";
import { RecentActivity } from "./components/RecentActivity";
import { ContributionCalendar } from "./components/ContributionCalendar";
import { useAdmin } from "@/components/AdminContext";

const EMPTY_HISTORY: RepositoryHistory = { daily: {}, traffic: {} };
const isHistory = (value: unknown): value is RepositoryHistory =>
    !!value && typeof value === "object" &&
    typeof (value as RepositoryHistory).daily === "object" && (value as RepositoryHistory).daily !== null &&
    typeof (value as RepositoryHistory).traffic === "object" && (value as RepositoryHistory).traffic !== null;

export function GitHubDashboard() {
    const { isAdmin, setIsAdmin } = useAdmin();
    const [privateView, setPrivateView] = useState(false);
    const [data, setData] = useState<DashboardData | null>(null);
    const [history, setHistory] = useState<RepositoryHistory>(EMPTY_HISTORY);
    const [loading, setLoading] = useState(false);
    const [stale, setStale] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshChecks, setRefreshChecks] = useState(0);
    const [error, setError] = useState("");
    const [selectedRepo, setSelectedRepo] = useState("");
    const controller = useRef<AbortController | null>(null);

    const load = useCallback(async (force = false, includePrivate = false, background = false) => {
        controller.current?.abort();
        const active = new AbortController();
        controller.current = active;
        setError(""); setLoading(true);
        if (!background) { setRefreshChecks(0); setRefreshing(false); if (includePrivate) setData(null); }
        try {
            const [response, historyResponse] = await Promise.all([
                fetch("/api/dashboard?refresh=" + Number(force) + "&private=" + Number(includePrivate), { signal: active.signal, cache: "no-store" }),
                fetch("/api/dashboard/history?private=" + Number(includePrivate), { signal: active.signal, cache: "no-store" }),
            ]);
            const result = await response.json();
            if (!response.ok) {
                if (response.status === 401) { setData(null); setIsAdmin(false); setPrivateView(false); }
                throw new Error(result.error || "Could not load the dashboard.");
            }
            // History is extra: the dashboard still works if it can't load or comes back malformed.
            // It is read before anything renders, so charts never start from an empty history.
            const savedHistory: unknown = historyResponse.ok ? await historyResponse.json().catch(() => null) : null;
            if (active.signal.aborted || controller.current !== active) return;
            setHistory(isHistory(savedHistory) ? savedHistory : EMPTY_HISTORY);
            setData(result.data); setStale(result.stale); setRefreshing(result.refreshing === true); setIsAdmin(result.isAdmin); setPrivateView(includePrivate);
        } catch (failure) {
            if (!active.signal.aborted && controller.current === active) setError(failure instanceof Error ? failure.message : "Could not load the dashboard.");
        } finally { if (controller.current === active) setLoading(false); }
    }, [setIsAdmin]);
    // The effect starts an external request and cancels it when the page unmounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void load(); return () => controller.current?.abort(); }, [load]);
    // Recheck the public view when another tab ends an owner session.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { if (privateView && !isAdmin) { setData(null); void load(false, false); } }, [privateView, isAdmin, load]);
    useEffect(() => {
        const delays = [5000, 10000, 20000, 30000, 45000, 60000];
        if (!refreshing || loading || refreshChecks >= delays.length) return;
        const timer = setTimeout(() => { setRefreshChecks((value) => value + 1); void load(false, privateView, true); }, delays[refreshChecks]);
        return () => clearTimeout(timer);
    }, [refreshing, loading, privateView, load, refreshChecks]);
    const signOut = async () => {
        try {
            const response = await fetch("/api/auth/logout", { method: "POST" });
            if (!response.ok && response.status !== 401) throw new Error("Could not sign out. Try again.");
            setIsAdmin(false); setPrivateView(false); setData(null); await load();
        } catch { setError("Could not sign out. Check your connection and try again."); }
    };

    // Sections render only once data arrives, so a link like /dashboard#activity scrolls then.
    const loaded = data !== null;
    useEffect(() => {
        if (!loaded || !window.location.hash) return;
        requestAnimationFrame(() => document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView());
    }, [loaded]);

    const repos = useMemo(() => data?.repos ?? [], [data]);

    // Each repository keeps one color slot (1-8) for the whole page, ranked once by size,
    // so lines and table dots never change color when the metric or range changes.
    const colorFor = useMemo(() => {
        const ranked = [...repos].sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0) || b.stars - a.stars || a.name.localeCompare(b.name));
        const slots = new Map(ranked.map((repo, i) => [repo.name, (i % 8) + 1]));
        return (name: string) => slots.get(name) ?? 8;
    }, [repos]);

    const totals = useMemo(() => {
        const sumChange = (metric: "downloads" | "stars" | "forks") => {
            const changes = repos.map((r) => changeOver(history.daily[r.name], metric)).filter((v): v is number => v !== null);
            return changes.length ? changes.reduce((a, b) => a + b, 0) : null;
        };
        const traffic = repos.map((r) => trafficTotals(history.traffic[r.name])).filter((t): t is NonNullable<typeof t> => t !== null);
        const trafficSum = (key: "views" | "viewUniques" | "clones" | "cloneUniques") => traffic.length ? traffic.reduce((s, t) => s + t[key], 0) : null;
        return {
            downloads: summarize(repos, "downloads"), stars: summarize(repos, "stars"), forks: summarize(repos, "forks"),
            issues: summarize(repos, "issues"),
            downloads30: sumChange("downloads"), stars30: sumChange("stars"), forks30: sumChange("forks"),
            views: trafficSum("views"), viewUniques: trafficSum("viewUniques"), clones: trafficSum("clones"), cloneUniques: trafficSum("cloneUniques"),
        };
    }, [repos, history]);

    if (data?.authenticated && !isAdmin) return <div className="analytics" role="status">Loading…</div>;

    // Changes cover 30 days once that much history is saved; until then, since the first saved day.
    const start = historyStart(history);
    const fullWindow = coversWindow(history) || !start;
    const changeLabel = fullWindow ? "30 Days" : `Since ${calendarDay(start)}`;
    const change = (value: number | null, fallback: string) => value === null ? fallback
        : `${value >= 0 ? "+" : ""}${value.toLocaleString()} ${fullWindow ? "in 30 days" : `since ${calendarDay(start)}`}`;

    const tiles: Array<{ label: string; icon: LucideIcon; value: number | null; note: string }> = [
        { label: "Downloads", icon: Download, value: data ? totals.downloads.value : null, note: change(totals.downloads30, "All releases") },
        { label: "Stars", icon: Star, value: data ? totals.stars.value : null, note: change(totals.stars30, "All repositories") },
        { label: "Forks", icon: GitFork, value: data ? totals.forks.value : null, note: change(totals.forks30, "All repositories") },
        { label: "Views", icon: Eye, value: totals.views, note: totals.viewUniques === null ? "Unavailable" : `${totals.viewUniques.toLocaleString()} unique, 14 days` },
        { label: "Clones", icon: CloneIcon, value: totals.clones, note: totals.cloneUniques === null ? "Unavailable" : `${totals.cloneUniques.toLocaleString()} unique, 14 days` },
        { label: "Open Issues", icon: CircleDot, value: data ? totals.issues.value : null, note: "All repositories" },
    ];

    return <div className="analytics">
        <section id="overview" className="analytics-overview" aria-label="Overview">
            <header className="analytics-head">
                <h1>GitHub Dashboard</h1>
                <p className="analytics-fresh" role="status" aria-live="polite">
                    {loading && !data ? "Loading…" : data ? <>Updated {ago(data.fetchedAt)} · Refreshes daily at midnight IST{privateView && " · Including private"}</> : "Not loaded"}
                </p>
                {isAdmin && <div className="analytics-owner">
                    <button className="personal-button" onClick={() => void load(true, privateView)} disabled={loading}><RefreshCw size={14} aria-hidden="true" /> Refresh</button>
                    <button className="personal-button" disabled={loading} onClick={() => void load(true, !privateView)}>{privateView ? "Public only" : "Include private"}</button>
                    <button className="personal-button" onClick={() => void signOut()}>Sign out</button>
                </div>}
            </header>

            {error && <div className="dashboard-notice" role="alert">{error}<button onClick={() => void load(true, privateView)} disabled={loading}>Try again</button></div>}
            {data?.errors.map((message) => <div className="dashboard-notice" role="status" key={message}>{message}</div>)}
            {stale && !error && refreshing && <p className="analytics-footnote" role="status">Showing saved data while refreshing. Updates appear here automatically.</p>}

            <div className="analytics-tiles" aria-label="Totals">
                {tiles.map(({ label, icon: Icon, value, note }) => (
                    <div className="analytics-tile" key={label}>
                        <span><Icon size={14} aria-hidden="true" />{label}</span>
                        <strong>{value === null ? "–" : value.toLocaleString()}</strong>
                        <small>{note}</small>
                    </div>
                ))}
            </div>
        </section>

        {!data ? <div className="dashboard-initial-state">{loading ? <><span className="dashboard-loading-dot" />Loading repositories…</> : "Nothing to show. Try again."}</div> : <>
            <TrendChart history={history} colorFor={colorFor} />

            <section id="repositories" className="analytics-stack" aria-label="Repositories">
                <AppLeaderboard repos={repos} history={history} isAdmin={isAdmin} colorFor={colorFor} changeLabel={changeLabel}
                    onSelect={(name) => { setSelectedRepo(name); requestAnimationFrame(() => document.getElementById("repository-insights")?.scrollIntoView({ behavior: "smooth", block: "start" })); }} />
                <RepositoryInsights data={data} selected={selectedRepo} onSelect={setSelectedRepo} colorFor={colorFor} />
            </section>

            <section id="activity" className="analytics-pair" aria-label="Activity">
                <RecentActivity data={data} />
                <OpenItems key={String(data.authenticated)} data={data} />
            </section>

            <section id="contributions" aria-label="Contributions">
                {data.contributions ? <ContributionCalendar calendar={data.contributions} login={data.login} /> : <p className="analytics-empty">The contribution calendar is unavailable right now.</p>}
            </section>
        </>}

        <p className="analytics-footnote analytics-end">Downloads count release assets. Views and clones cover GitHub&apos;s last 14 days.{isAdmin && " Private repositories are shown only to you."}</p>
    </div>;
}
