import type { Metadata } from "next";
import Link from "next/link";
// The portfolio's theme tokens and base styles, plus the original 404 card styles.
import "./(site)/styles/index-base.css";
import "./(site)/styles/oled.css";
import "./not-found.css";
import { NotFoundScene } from "@/components/site/NotFoundScene";

export const metadata: Metadata = { title: "404 - Page Not Found | Tremors", robots: { index: false, follow: true } };

/** The original portfolio 404 card, with an animated scene in place of the GIF. */
export default function NotFound() {
    return (
        <main className="container-404">
            <div className="card">
                <NotFoundScene />
                <h1 className="card-title">Page Not Found</h1>
                <p className="card-description">
                    The page you&apos;re looking for doesn&apos;t exist or has been moved. Let&apos;s get you back on track.
                </p>
                <div className="button-container">
                    <Link href="/" className="home-button">Go Home</Link>
                    <a href="/terminal" className="secondary-button">Open Terminal</a>
                </div>
            </div>
        </main>
    );
}
