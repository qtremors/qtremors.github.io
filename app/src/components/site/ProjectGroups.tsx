"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { badgeLabel } from "@/lib/badges";
import type { HomeProject } from "@/lib/home-data";
import type { PROJECT_CATEGORIES, ProjectStatus } from "@/lib/portfolio";

/* The original portfolio's project grid (home.js), ported to TypeScript with the same markup
   and classes, so the original CSS styles it unchanged. */

type Category = (typeof PROJECT_CATEGORIES)[number];

const PREVIEW_COUNT = 3;
const EXPANDED_KEY = "portfolio_expanded_groups";

const STATUS_BADGES: Record<ProjectStatus, { className: string; label: string; path: string }> = {
    wip: { className: "wip-badge", label: "Development", path: "M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z" },
    beta: { className: "beta-badge", label: "Beta", path: "M11 11.33L6 18h12l-5-6.67V6h-2v5.33zM15.96 4h-7.92L9 5.28V11l-5 6.67c-.75.98-.05 2.33 1.2 2.33h13.6c1.25 0 1.95-1.35 1.2-2.33L15 11V5.28L15.96 4z" },
    archive: { className: "archive-badge", label: "Archived", path: "M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.47 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM6.24 5h11.52l.83 1H5.41l.83-1zM5 19V8h14v11H5zm3-5h2l2 2 2-2h2v-2H8v2z" },
    poc: { className: "poc-badge", label: "POC", path: "M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z" },
};

const DESTINATIONS = [
    { key: "website", label: "Website" },
    { key: "live", label: "Live" },
    { key: "demo", label: "Demo" },
] as const;

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/* --- Logo normalization: logos ship with different built-in padding, so measure each
   logo's visible pixels once and scale it to a common size. --- */
const LOGO_FILL = 0.62;
const SAMPLE = 96;

function normalizeLogo(img: HTMLImageElement): void {
    if (!img.naturalWidth || !img.clientWidth) return;
    const ratio = img.naturalWidth / img.naturalHeight || 1;
    const w = ratio >= 1 ? SAMPLE : Math.round(SAMPLE * ratio);
    const h = ratio >= 1 ? Math.round(SAMPLE / ratio) : SAMPLE;
    let data: Uint8ClampedArray;
    try {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        data = ctx.getImageData(0, 0, w, h).data;
    } catch {
        return; // unreadable pixels: keep the default fit
    }
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (data[i + 3] > 24 && !(data[i] > 236 && data[i + 1] > 236 && data[i + 2] > 236)) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    if (maxX < 0) return;
    const style = getComputedStyle(img);
    const boxW = img.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const boxH = img.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const fit = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
    const drawnW = img.naturalWidth * fit;
    const drawnH = img.naturalHeight * fit;
    const fw = (maxX - minX + 1) / w;
    const fh = (maxY - minY + 1) / h;
    const scale = Math.max(0.5, Math.min(3, Math.min((img.clientHeight * LOGO_FILL) / (fh * drawnH), (boxW * 0.9) / (fw * drawnW))));
    const shiftX = (0.5 - (minX + maxX + 1) / 2 / w) * drawnW * scale;
    const shiftY = (0.5 - (minY + maxY + 1) / 2 / h) * drawnH * scale;
    img.style.transform = `translate(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px) scale(${scale.toFixed(3)})`;
}

const normalizeVisibleLogos = () =>
    document.querySelectorAll<HTMLImageElement>(".portfolio-group .img-wrapper img").forEach((img) => img.complete && normalizeLogo(img));

function useExpandedGroups() {
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    useEffect(() => {
        try {
            const saved: unknown = JSON.parse(sessionStorage.getItem(EXPANDED_KEY) ?? "[]");
            // Restore browser-only state once, after hydration.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            if (Array.isArray(saved)) setExpanded(new Set(saved.filter((v): v is string => typeof v === "string")));
        } catch { /* storage unavailable */ }
    }, []);
    const toggle = useCallback((id: string) => {
        setExpanded((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id); else next.add(id);
            try { sessionStorage.setItem(EXPANDED_KEY, JSON.stringify([...next])); } catch { /* storage unavailable */ }
            return next;
        });
    }, []);
    return { expanded, toggle };
}

function ProjectCard({ project, extra }: { project: HomeProject; extra: boolean }) {
    const status = project.status ? STATUS_BADGES[project.status] : null;
    // The card itself opens project.destination, so only show buttons for other places.
    const destinations = DESTINATIONS.filter((d) => project[d.key] && project[d.key] !== project.destination);
    // Downloads always go to the full releases page, never one release.
    const releasesUrl = `${project.repo.replace(/\/+$/, "")}/releases`;

    // The whole card opens the project; real links inside it handle themselves.
    const openCard = (event: MouseEvent<HTMLElement>) => {
        if ((event.target as HTMLElement).closest("a")) return;
        window.open(project.destination, "_blank", "noopener");
    };

    return (
        <article
            className={`portfolio-item fade-in${project.status ? ` is-${project.status}` : ""}${extra ? " is-extra" : ""}`}
            data-href={project.destination}
            onClick={openCard}
        >
            <a href={project.destination} {...external} className="project-card-link" aria-label={`Open ${project.title}`} tabIndex={-1}>
                <div className="img-wrapper">
                    {status && (
                        <div className={status.className}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={status.path} /></svg>
                            <span>{status.label}</span>
                        </div>
                    )}
                    <img src={`/${project.image}`} alt={`${project.title} logo`} loading="lazy" onLoad={(e) => normalizeLogo(e.currentTarget)} />
                </div>
            </a>
            <div className="portfolio-content">
                <h3><a href={project.destination} {...external} className="project-title-link">{project.title}</a></h3>
                <p className="project-description">{project.description}</p>
                <div className="tech-badges">
                    {project.badges.map((badge) => <span key={badge} className={badge}>{badgeLabel(badge)}</span>)}
                </div>
                {(project.stars !== null || !!project.downloads || project.latestTag) && (
                    <ul className="project-stats" aria-label="GitHub numbers">
                        {project.stars !== null && (
                            <li title="GitHub stars">
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>
                                {compact.format(project.stars)}
                            </li>
                        )}
                        {!!project.downloads && (
                            <li title="Release downloads">
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                                {compact.format(project.downloads)}
                            </li>
                        )}
                        {project.latestTag && (
                            <li title="Latest release">
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>
                                {project.latestTag}
                            </li>
                        )}
                    </ul>
                )}
                <div className="portfolio-links">
                    {destinations.map((d) => (
                        <a key={d.key} href={project[d.key]} {...external} className="link-primary">{d.label} →</a>
                    ))}
                    {project.download && (
                        <a href={releasesUrl} {...external} className="link-secondary link-download" title={`${project.title} releases`} aria-label={`${project.title} releases`}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                        </a>
                    )}
                    <a href={project.repo} {...external} className="link-secondary">GitHub →</a>
                </div>
            </div>
        </article>
    );
}

/** The original "Explore More Projects" card. */
function ExploreCard() {
    return (
        <article className="portfolio-item portfolio-item-more" id="github-card">
            <div className="portfolio-image-container" style={{ borderBottom: "2px dotted var(--md-outline)" }}>
                <img src="/assets/tremors_github.png" alt="More Projects on GitHub" loading="lazy" />
            </div>
            <div className="portfolio-content">
                <h3>Explore More Projects</h3>
                <p>See the rest of my tools, experiments, and unfinished ideas on GitHub.</p>
                <div className="card-actions" id="github-card-actions">
                    <a href="https://github.com/qtremors" {...external} className="card-btn btn-github">Visit GitHub &rarr;</a>
                </div>
            </div>
        </article>
    );
}

export function ProjectGroups({ projects, categories }: { projects: HomeProject[]; categories: readonly Category[] }) {
    const { expanded, toggle } = useExpandedGroups();
    const groups = categories
        .map((category) => ({ category, items: projects.filter((p) => p.category === category.id) }))
        .filter((group) => group.items.length > 0);

    useEffect(() => {
        let timer = 0;
        const onResize = () => { window.clearTimeout(timer); timer = window.setTimeout(normalizeVisibleLogos, 150); };
        window.addEventListener("resize", onResize);
        return () => { window.removeEventListener("resize", onResize); window.clearTimeout(timer); };
    }, []);
    // Cards revealed by "Show All" had no size when their logos loaded.
    useEffect(() => { normalizeVisibleLogos(); }, [expanded]);

    return (
        <div className="portfolio-groups" id="portfolio-groups">
            {groups.map(({ category, items }, groupIndex) => {
                const isOpen = expanded.has(category.id);
                const isLast = groupIndex === groups.length - 1;
                return (
                    <div className={`portfolio-group${isOpen ? " is-expanded" : ""}`} id={`work-${category.id}`} key={category.id}>
                        <h3 className="portfolio-group-title">{category.title}<span className="portfolio-group-count">{items.length}</span></h3>
                        <div className="portfolio-grid" id={`work-${category.id}-grid`}>
                            {items.map((project, index) => <ProjectCard key={project.id} project={project} extra={index >= PREVIEW_COUNT} />)}
                            {isLast && <ExploreCard />}
                        </div>
                        {items.length > PREVIEW_COUNT && (
                            <button
                                type="button"
                                className="card-btn btn-github group-toggle"
                                aria-controls={`work-${category.id}-grid`}
                                aria-expanded={isOpen}
                                onClick={() => {
                                    toggle(category.id);
                                    if (isOpen) document.getElementById(`work-${category.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }}
                            >
                                <span className="btn-text">{isOpen ? "Show Less" : `Show All ${items.length}`}</span>
                                <span className="btn-icon" aria-hidden="true">{isOpen ? "↑" : "↓"}</span>
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
