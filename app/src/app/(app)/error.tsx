"use client";

/** Terminal and Nexus errors. Plain on purpose: no header to fail along with the page. */
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return <div className="personal-site"><main className="personal-container"><section className="page-message">
        <h1>This page couldn&apos;t load.</h1>
        <p>Please try again.</p>
        <div style={{ display: "flex", gap: 12 }}>
            <button className="personal-button personal-button-primary" onClick={reset}>Try Again</button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load recovers from a broken client state */}
            <a className="personal-button" href="/">Home</a>
        </div>
    </section></main></div>;
}
