import "./globals.css";
import "./personal.css";

/** Dashboard, Terminal and Nexus: the app's own styles. */
export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <>
            <a href="#main-content" className="skip-link">Skip to content</a>
            <div id="main-content" tabIndex={-1}>{children}</div>
        </>
    );
}
