// The original portfolio stylesheets, in their original order.
import "./styles/index-animations.css";
import "./styles/index-base.css";
import "./styles/index-navigation.css";
import "./styles/index-sections.css";
import "./styles/oled.css";
import "./styles/dots.css";
import "./styles/site-additions.css";
import { SiteHeader, Footer } from "@/components/site/OriginalMarkup";
import { MobileNav } from "@/components/site/SiteNav";
import { SiteBehaviors } from "@/components/site/SiteBehaviors";

/** Home and Dashboard: the original portfolio frame around each page. */
export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <>
            <a href="#main" className="skip-link">Skip to main content</a>
            <SiteHeader />
            <MobileNav />
            <main id="main">{children}</main>
            <Footer />
            <div id="toast" className="toast-notification" role="status" aria-live="polite" aria-atomic="true"></div>
            <SiteBehaviors />
        </>
    );
}
