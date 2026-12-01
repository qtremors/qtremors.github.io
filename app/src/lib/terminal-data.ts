import "server-only";
import { db } from "@/lib/db";
import { terminalPreferences } from "@/lib/db/schema";
import { getCachedPublicDashboard } from "@/lib/dashboard/server";
import type { PortfolioData } from "@/types";

export async function getTerminalData(): Promise<PortfolioData> {
    const [data, preferences] = await Promise.all([getCachedPublicDashboard(), db.select().from(terminalPreferences).catch(() => [])]);
    if (!data) return { user: null, repos: [], featuredRepos: [], activity: [], recentCommits: [], recentActivity: [], totalStars: 0, totalCommits: 0, error: null, notice: "Repository data is unavailable. Terminal commands and owner sign-in still work. Open Dashboard to refresh repositories." };
    const hidden = new Set(preferences.filter((item) => item.hidden).map((item) => item.id));
    const repos = data.repos.map((repo) => ({
        id: repo.id, name: repo.name, full_name: `${data.login}/${repo.name}`, description: repo.description,
        html_url: repo.url, homepage: null, stargazers_count: repo.stars, forks_count: repo.forks,
        language: repo.language, topics: repo.topics, pushed_at: repo.pushedAt, created_at: repo.createdAt,
        fork: repo.fork, hidden: hidden.has(repo.id),
    }));
    return {
        user: { login: data.login, name: data.name, avatar_url: data.avatar, bio: "Software Engineer", public_repos: data.repos.length, followers: data.followers, following: data.following, html_url: data.url },
        repos, featuredRepos: [], activity: [], recentCommits: [], recentActivity: [],
        totalStars: repos.reduce((sum, repo) => sum + repo.stargazers_count, 0), totalCommits: 0, error: null,
    };
}
