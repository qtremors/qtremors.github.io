"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return <html lang="en"><body style={{ background: "#000", color: "#eee", fontFamily: "system-ui, sans-serif", padding: "10vh 8vw" }}><h1>This page couldn&apos;t load.</h1><button onClick={reset} style={{ padding: "12px 24px", borderRadius: 24, cursor: "pointer" }}>Try again</button></body></html>;
}
