"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The original portfolio's page behaviors (index.js and extras.js), ported to TypeScript:
 * theme toggle, active section links, header auto-hide, magnetic words, and reveal on scroll.
 */

const THEME_KEY = "theme_pref";
const MAGNET_RADIUS = 100;
const MAGNET_FORCE = 0.3;

const readThemePref = (): string | null => {
    try { return localStorage.getItem(THEME_KEY); } catch { return null; }
};
const saveThemePref = (value: string): void => {
    try { localStorage.setItem(THEME_KEY, value); } catch { /* lasts for this page only */ }
};

function useTheme() {
    useEffect(() => {
        const root = document.documentElement;
        const system = window.matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const saved = readThemePref();
            root.dataset.theme = saved === "light" || saved === "dark" ? saved : system.matches ? "dark" : "light";
        };
        const onSystemChange = () => { if (!readThemePref()) apply(); };
        const toggle = document.getElementById("theme-toggle");
        const onToggle = () => {
            const next = root.dataset.theme === "dark" ? "light" : "dark";
            root.dataset.theme = next;
            saveThemePref(next);
            window.dispatchEvent(new Event("tremors-theme")); // keeps the app's ThemeProvider in sync
        };
        apply();
        system.addEventListener("change", onSystemChange);
        toggle?.addEventListener("click", onToggle);
        return () => {
            system.removeEventListener("change", onSystemChange);
            toggle?.removeEventListener("click", onToggle);
        };
    }, []);
}

/**
 * Highlights the section link for whatever crosses the middle of the screen. It looks the
 * sections up on every check, so sections that render late (the dashboard loads its data
 * after the page) still count.
 */
function useActiveNav(pathname: string) {
    useEffect(() => {
        const ids = () => Array.from(new Set(Array.from(document.querySelectorAll<HTMLAnchorElement>(".nav-item"))
            .map((link) => link.getAttribute("href")?.split("#")[1]).filter((id): id is string => !!id)));
        const setActive = (id: string) => document.querySelectorAll<HTMLAnchorElement>(".nav-item")
            .forEach((link) => link.classList.toggle("active", link.getAttribute("href")?.endsWith(`#${id}`) ?? false));

        let queued = false;
        const update = () => {
            queued = false;
            const all = ids();
            if (!all.length) return;
            let current = all[0];
            const middle = window.innerHeight / 2;
            for (const id of all) {
                const section = document.getElementById(id);
                if (section && section.getBoundingClientRect().top <= middle) current = id;
            }
            // At the very bottom, the last section wins even if it is too short to reach the middle.
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
                const last = all.filter((id) => document.getElementById(id)).at(-1);
                if (last) current = last;
            }
            setActive(current);
        };
        const onScroll = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [pathname]);
}

function useAutoHide() {
    useEffect(() => {
        const header = document.querySelector<HTMLElement>(".top-app-bar");
        const bottomNav = document.querySelector<HTMLElement>(".navigation-bar");
        let lastY = window.scrollY;
        let queued = false;

        const update = () => {
            queued = false;
            const y = window.scrollY;
            if (Math.abs(y - lastY) <= 5) return;
            const hide = y > lastY && y > (header?.offsetHeight ?? 100);
            header?.classList.toggle("hidden", hide);
            bottomNav?.classList.toggle("hidden", hide);
            lastY = y;
        };
        // One check per frame: a debounce would only fire after scrolling stops.
        const onScroll = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(update);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
}

function useMagneticWords(pathname: string) {
    useEffect(() => {
        const words = Array.from(document.querySelectorAll<HTMLElement>(".magnetic-word"));
        const sections = Array.from(document.querySelectorAll<HTMLElement>(".hero, #about"));
        if (words.length === 0) return;

        const cleanups: Array<() => void> = [];
        for (const section of sections) {
            let ticking = false;
            const onMove = (event: MouseEvent) => {
                if (ticking) return;
                ticking = true;
                requestAnimationFrame(() => {
                    ticking = false;
                    for (const word of words) {
                        const rect = word.getBoundingClientRect();
                        const dx = event.clientX - (rect.left + rect.width / 2);
                        const dy = event.clientY - (rect.top + rect.height / 2);
                        const distance = Math.hypot(dx, dy);
                        if (distance < MAGNET_RADIUS) {
                            const force = (MAGNET_RADIUS - distance) / MAGNET_RADIUS;
                            word.style.transform = `translate(${dx * force * -MAGNET_FORCE}px, ${dy * force * -MAGNET_FORCE}px)`;
                        } else {
                            word.style.transform = "translate(0px, 0px)";
                        }
                    }
                });
            };
            const onLeave = () => words.forEach((word) => { word.style.transform = "translate(0px, 0px)"; });
            section.addEventListener("mousemove", onMove);
            section.addEventListener("mouseleave", onLeave);
            cleanups.push(() => {
                section.removeEventListener("mousemove", onMove);
                section.removeEventListener("mouseleave", onLeave);
            });
        }
        return () => cleanups.forEach((cleanup) => cleanup());
    }, [pathname]);
}

function useReveal(pathname: string) {
    useEffect(() => {
        const items = document.querySelectorAll(".reveal-item:not(.reveal-active)");
        if (!("IntersectionObserver" in window)) {
            items.forEach((item) => item.classList.add("reveal-active"));
            return;
        }
        const observer = new IntersectionObserver((entries, obs) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add("reveal-active");
                obs.unobserve(entry.target);
            }
        }, { root: null, threshold: 0.15 });
        items.forEach((item) => observer.observe(item));
        return () => observer.disconnect();
    }, [pathname]);
}

/** Centers the hero between the top bar and the mobile bottom nav, as the original did. */
function useHeroSafeZones(pathname: string) {
    useEffect(() => {
        const update = () => {
            const hero = document.querySelector<HTMLElement>(".hero");
            if (!hero) return;
            const top = document.querySelector<HTMLElement>(".top-app-bar")?.offsetHeight ?? 100;
            let bottom = 60;
            const nav = document.querySelector<HTMLElement>(".navigation-bar");
            if (nav && getComputedStyle(nav).display !== "none") bottom = window.innerHeight - nav.getBoundingClientRect().top + 20;
            hero.style.setProperty("--hero-pad-top", `${top}px`);
            hero.style.setProperty("--hero-pad-bottom", `${bottom}px`);
        };
        update();
        const late = window.setTimeout(update, 100);
        window.addEventListener("resize", update);
        return () => { window.clearTimeout(late); window.removeEventListener("resize", update); };
    }, [pathname]);
}

/**
 * Opens a page at its #section. The browser's own jump is lost on first load because the
 * hero resizes itself and the project cards stream in afterwards, so jump once the page is
 * ready and again after late content settles (unless the visitor has scrolled meanwhile).
 */
function useHashScroll(pathname: string) {
    useEffect(() => {
        const id = decodeURIComponent(window.location.hash.slice(1));
        if (!id) return;
        let userScrolled = false;
        const markUser = () => { userScrolled = true; };
        const jump = () => {
            if (userScrolled) return;
            const target = document.getElementById(id);
            if (target) target.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" });
        };
        const frame = requestAnimationFrame(jump);
        const late = window.setTimeout(jump, 600);
        window.addEventListener("wheel", markUser, { passive: true });
        window.addEventListener("touchmove", markUser, { passive: true });
        window.addEventListener("keydown", markUser);
        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(late);
            window.removeEventListener("wheel", markUser);
            window.removeEventListener("touchmove", markUser);
            window.removeEventListener("keydown", markUser);
        };
    }, [pathname]);
}

export function SiteBehaviors() {
    const pathname = usePathname();
    useHashScroll(pathname);
    useHeroSafeZones(pathname);
    useTheme();
    useActiveNav(pathname);
    useAutoHide();
    useMagneticWords(pathname);
    useReveal(pathname);
    return null;
}
