/**
 * The portfolio's project list. src/content/projects.json is the single source:
 * the home page and the terminal both read it here, bundled at build time.
 */
import projectData from "@/content/projects.json";

export type ProjectCategory = "android" | "tools" | "apps" | "experiments";
export type ProjectStatus = "beta" | "wip" | "poc" | "archive";

export interface PortfolioProject {
    id: string;
    title: string;
    category: ProjectCategory;
    status?: ProjectStatus;
    image: string;
    description: string;
    badges: string[];
    website?: string;
    live?: string;
    demo?: string;
    download?: string;
    repo: string;
}

/** Same order and names as the portfolio page groups. */
export const PROJECT_CATEGORIES: ReadonlyArray<{ id: ProjectCategory; title: string; dir: string }> = [
    { id: "android", title: "Android Apps", dir: "android-apps" },
    { id: "tools", title: "Developer Tools", dir: "developer-tools" },
    { id: "apps", title: "Web & Desktop Apps", dir: "web-desktop-apps" },
    { id: "experiments", title: "Experiments", dir: "experiments" },
];

export const portfolioProjects = projectData as PortfolioProject[];

/** Where a project's card points: landing page, else live app, else demo, else repository. */
export const projectDestination = (project: PortfolioProject) =>
    project.website || project.live || project.demo || project.repo;
