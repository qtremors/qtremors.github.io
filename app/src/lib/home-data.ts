import "server-only";
import { getCachedPublicDashboard } from "@/lib/dashboard/server";
import { portfolioProjects, projectDestination, type PortfolioProject } from "@/lib/portfolio";

/** What a project card needs: portfolio data plus the live numbers the dashboard has cached. */
export interface HomeProject extends PortfolioProject {
    destination: string;
    stars: number | null;
    downloads: number | null;
    latestTag: string | null;
}

const repoName = (url: string) => url.replace(/\/+$/, "").split("/").pop()?.toLowerCase() ?? "";

/**
 * Joins each portfolio project with its repository's cached dashboard stats. Reads only the
 * saved snapshot (never calls GitHub), so the page stays fast and still renders without it.
 */
export async function getHomeProjects(): Promise<HomeProject[]> {
    const dashboard = await getCachedPublicDashboard().catch(() => null);
    const repos = new Map((dashboard?.repos ?? []).map((repo) => [repo.name.toLowerCase(), repo]));

    return portfolioProjects.map((project) => {
        const repo = repos.get(repoName(project.repo));
        return {
            ...project,
            // The repository's own GitHub description wins, so it is edited in one place.
            description: repo?.description?.trim() || project.description,
            destination: projectDestination(project),
            stars: repo?.stars ?? null,
            downloads: repo?.downloads ?? null,
            latestTag: repo?.latest?.tag ?? null,
        };
    });
}
