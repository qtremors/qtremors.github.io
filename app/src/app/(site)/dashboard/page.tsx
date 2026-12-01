import type { Metadata } from "next";
import { GitHubDashboard } from "./GitHubDashboard";
import "./dashboard.css";
import "./analytics.css";

export const metadata: Metadata = {
    title: "GitHub Dashboard | Tremors",
    description: "Downloads, stars, views, and activity across my repositories, refreshed daily.",
    alternates: { canonical: "https://tremors.vercel.app/dashboard" },
};

/** A portfolio page: same header, mobile nav, footer, and section styling as the home page. */
export default function DashboardPage() {
    return (
        <section id="dashboard" className="dashboard-section">
            <div className="container">
                <GitHubDashboard />
            </div>
        </section>
    );
}
