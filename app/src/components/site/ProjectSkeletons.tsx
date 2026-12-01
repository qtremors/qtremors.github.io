/** The original shimmering placeholder cards, shown while the projects section streams in. */
function SkeletonCard() {
    return (
        <article className="portfolio-item skeleton-card">
            <div className="skeleton skeleton-image"></div>
            <div className="portfolio-content">
                <div className="skeleton skeleton-title"></div>
                <div className="skeleton skeleton-text"></div>
                <div className="skeleton skeleton-text short"></div>
            </div>
        </article>
    );
}

export function ProjectSkeletons() {
    return (
        <div className="portfolio-grid" aria-busy="true">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
        </div>
    );
}
