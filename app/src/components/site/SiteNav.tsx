"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/* Section links for the top bar and the mobile bottom nav. Each page lists its own
   sections, so the dashboard never shows the home page's About or Contact. */

interface NavLink { href: string; label: string; aria: string; icon: string }

const HOME: NavLink[] = [
    { href: "/#home", label: "Home", aria: "Go to Home section", icon: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8h5z" },
    { href: "/#about", label: "About", aria: "Go to About section", icon: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" },
    { href: "/#skills", label: "Tech", aria: "Go to Technologies section", icon: "M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" },
    { href: "/#portfolio", label: "Work", aria: "Go to Work", icon: "M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" },
    { href: "/#contact", label: "Contact", aria: "Go to Contact section", icon: "M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6zm-2 0l-8 5-8-5h16zm0 12H4V8l8 5 8-5v10z" },
];

const DASHBOARD: NavLink[] = [
    { href: "/dashboard#overview", label: "Overview", aria: "Go to Overview", icon: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" },
    { href: "/dashboard#trends", label: "Trends", aria: "Go to Trends", icon: "M3.5 18.49l6-6.01 4 4L22 6.92l-1.41-1.41-7.09 7.97-4-4L2 16.99z" },
    { href: "/dashboard#repositories", label: "Repos", aria: "Go to Repositories", icon: "M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z" },
    { href: "/dashboard#activity", label: "Activity", aria: "Go to Activity", icon: "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6a7 7 0 1 1 2.06 4.94l-1.42 1.42A9 9 0 1 0 13 3zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" },
    { href: "/dashboard#contributions", label: "Commits", aria: "Go to Contributions", icon: "M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" },
];

function useLinks(): NavLink[] {
    return usePathname().startsWith("/dashboard") ? DASHBOARD : HOME;
}

export function DesktopNav() {
    const links = useLinks();
    return (
        <nav className="desktop-nav">
            {links.map((link, i) => <Link key={link.href} href={link.href} className={`nav-item${i === 0 ? " active" : ""}`}>{link.label}</Link>)}
        </nav>
    );
}

export function MobileNav() {
    const links = useLinks();
    return (
        <nav className="navigation-bar">
            {links.map((link, i) => (
                <Link key={link.href} href={link.href} className={`nav-item${i === 0 ? " active" : ""}`} aria-label={link.aria}>
                    <span className="icon"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 0 24 24" width="24px" fill="currentColor" aria-hidden="true"><path d={link.icon} /></svg></span>
                    <span className="label">{link.label}</span>
                </Link>
            ))}
        </nav>
    );
}
