import Image from "next/image";
import { portfolioProjects } from "@/lib/portfolio";

/** Repository name (lowercase) to its project logo, from the site's project list. */
const LOGOS = new Map(portfolioProjects.map((p) => [p.repo.replace(/\/+$/, "").split("/").pop()!.toLowerCase(), `/${p.image}`]));

/**
 * A small circular logo before a repository's name. Repositories without a logo get their
 * first letter on their chart color instead.
 * next/image serves a tiny resized copy, so large logo files cost almost nothing here.
 */
export function RepoIcon({ name, slot, size = 22 }: { name: string; slot: number; size?: number }) {
    const logo = LOGOS.get(name.toLowerCase());
    return (
        <span className="repo-icon" style={{ "--ring": `var(--series-${slot})`, width: size, height: size } as React.CSSProperties} aria-hidden="true">
            {logo
                ? <Image src={logo} alt="" width={size} height={size} sizes={`${size}px`} />
                : <span className="repo-icon-letter">{name.replace(/[^a-z0-9]/gi, "").charAt(0).toUpperCase() || "?"}</span>}
        </span>
    );
}
