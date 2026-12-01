export interface DashboardRelease {
    id: number; repo: string; tag: string; name: string; url: string; publishedAt: string;
    downloads: number; prerelease: boolean;
    assets: Array<{ name: string; downloads: number; size: number; url: string }>;
}
export interface DashboardRepo {
    id: number; name: string; description: string; url: string; language: string;
    topics: string[]; private: boolean; fork: boolean; archived: boolean;
    createdAt: string; pushedAt: string; stars: number; forks: number; size: number;
    issues: number | null; prs: number | null; downloads: number | null;
    latestDownloads: number | null; releaseCount: number | null;
    latest: { tag: string; url: string } | null; errors: string[];
}
export interface ContributionDay { date: string; count: number; level: number }
export interface ContributionCalendar { total: number; days: ContributionDay[]; fetchedAt: string }
export interface DashboardItem {
    id: number; repo: string; number: number; title: string; url: string; kind: "issue" | "pr";
    author: string; updatedAt: string; comments: number; labels: string[];
    createdAt?: string;
}
export interface DashboardRecentEvent {
    id: string; repoId: number; repo: string; kind: "downloads" | "stars" | "issue" | "pr" | "comment" | "release" | "discussion";
    title: string; detail: string; url: string; occurredAt: string; source: "github" | "observed";
    amount?: number; thread?: number; since?: string; commentType?: "thread" | "review" | "discussion";
}
export interface StarHistory {
    fetchedAt: string; stars: number;
    weeks: Array<{ date: string; count: number; total: number }>;
}
export interface DashboardData {
    login: string; name: string; avatar: string; url: string; followers: number; following?: number;
    repos: DashboardRepo[]; releases: DashboardRelease[]; contributions?: ContributionCalendar | null;
    openItems?: DashboardItem[];
    recentEvents?: DashboardRecentEvent[]; activityAvailable?: boolean; activityVersion?: number;
    fetchedAt: string; completed: number; listComplete: boolean;
    authenticated: boolean; errors: string[]; remaining: number | null; resetAt: number | null;
}
export interface DashboardSnapshot {
    date: string; stars: number; forks: number; downloads: number; repos: number; releases: number;
}
export type NumericMetric = "stars" | "forks" | "downloads" | "issues" | "prs" | "releaseCount";
