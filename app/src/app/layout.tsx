import type { Metadata } from "next";
import { AppProviders } from "@/components/AppProviders";

// Styles live in the route groups, not here: (site) uses the original portfolio CSS and
// (app) uses the dashboard and terminal CSS, so neither one's resets leak into the other.
export const metadata: Metadata = {
    title: "Tremors",
    description: "The personal website of Tremors. Software, interests, and links to my work.",
    authors: [{ name: "Tremors", url: "https://github.com/qtremors" }],
    icons: { icon: { url: "/alien.svg", type: "image/svg+xml" }, shortcut: "/favicon.ico" },
    openGraph: { title: "Tremors", description: "Software, projects, and a little about me.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" data-theme="dark" suppressHydrationWarning>
            <head><script dangerouslySetInnerHTML={{ __html: "var t=null;try{t=localStorage.getItem('theme_pref')}catch{}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t" }} /></head>
            <body>
                <AppProviders>{children}</AppProviders>
            </body>
        </html>
    );
}
