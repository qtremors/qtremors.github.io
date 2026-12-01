/**
 * Shared Types
 * Central type definitions for the portfolio
 */

// ============================================
// GITHUB TYPES
// ============================================

export interface GitHubUser {
    login: string;
    name: string;
    avatar_url: string;
    bio: string;
    public_repos: number;
    followers: number;
    following?: number;
    html_url: string;
}

export interface GitHubRepo {
    id: number;
    name: string;
    full_name: string;
    description: string | null;
    html_url: string;
    homepage: string | null;
    stargazers_count: number;
    forks_count: number;
    language: string | null;
    topics: string[];
    pushed_at: string;
    created_at: string;
    fork: boolean;
    // Admin properties (from database)
    featured?: boolean;
    order?: number;
    hidden?: boolean;
    // Image settings
    imageSource?: "github" | "custom" | "none" | null;
    customImageUrl?: string | null;
}

export interface GitHubEvent {
    id: string;
    type: string;
    repo: {
        name: string;
        url: string;
    };
    created_at: string;
    payload: {
        commits?: Array<{
            message: string;
            sha: string;
        }>;
        action?: string;
        ref?: string;
        ref_type?: string;
    };
}

// Commit type for displaying recent commits
export interface GitHubCommit {
    sha: string;
    message: string;
    date: string;
    repoName: string;
    repoUrl: string;
    author: string;
}

// Release types for GitHub stats and download graphs
export interface GitHubReleaseAsset {
    id: number;
    name: string;
    size: number;
    download_count: number;
    created_at: string;
    updated_at: string;
    browser_download_url: string;
    content_type?: string;
}

export interface GitHubRelease {
    id: number;
    tag_name: string;
    name: string | null;
    body: string | null;
    draft: boolean;
    prerelease: boolean;
    created_at: string;
    published_at: string;
    html_url: string;
    repo_name: string;
    total_downloads: number;
    assets: GitHubReleaseAsset[];
}

export interface RepoDownloadStats {
    repoName: string;
    downloads: number;
    releasesCount: number;
    latestReleaseTag: string;
    latestReleaseDate: string;
    stars: number;
}

export interface TopAssetStat {
    name: string;
    repoName: string;
    releaseTag: string;
    downloads: number;
    size: number;
    downloadUrl: string;
    publishedAt: string;
}

export interface LanguageStat {
    language: string;
    count: number;
    percentage: number;
    color: string;
}

export interface RepoGrowthPoint {
    period: string; // e.g. "2025 Q3" or "2025-09"
    newRepos: number;
    cumulativeRepos: number;
    repos: string[];
}

export interface TrendSeriesPoint {
    date: string;
    label: string;
    repoName: string;
    value: number;
    cumulativeValue: number;
    meta?: string;
}

export interface AccountStats {
    user: GitHubUser | null;
    totalDownloads: number;
    totalReleases: number;
    totalStars: number;
    totalCommits: number;
    totalRepos: number;
    totalForks: number;
    topDownloadedRelease: {
        repoName: string;
        tagName: string;
        downloads: number;
    } | null;
    topDownloadedAsset: TopAssetStat | null;
    reposWithReleases: RepoDownloadStats[];
    releases: GitHubRelease[];
    topAssets: TopAssetStat[];
    languages: LanguageStat[];
    allRepos: GitHubRepo[];
    repoGrowth: RepoGrowthPoint[];
    fetchedAt: string;
}

// Unified activity item for displaying recent activity
export interface ActivityItem {
    id: string;
    type: 'commit' | 'create' | 'release' | 'pr' | 'star' | 'fork';
    title: string;
    repoName: string;
    repoUrl: string;
    date: string;
    description?: string;
}

// ============================================
// PORTFOLIO TYPES
// ============================================

export interface PortfolioData {
    notice?: string;
    user: GitHubUser | null;
    repos: GitHubRepo[];
    featuredRepos: GitHubRepo[];
    activity: GitHubEvent[];
    recentCommits: GitHubCommit[];
    recentActivity: ActivityItem[];
    totalStars: number;
    totalCommits: number;
    error: string | null;
}

export interface ModeProps {
    data: PortfolioData;
}

// ============================================
// TERMINAL TYPES
// ============================================

export interface TerminalLine {
    type: "input" | "output" | "error" | "success" | "system" | "heading";
    content: string;
}

export interface CommandBlock {
    command: string;
    lines: TerminalLine[];
}

export interface TuiSelector {
    type: "theme" | "font";
    options: string[];
    selectedIndex: number;
}

export type ThemeId = "dracula" | "tokyonight" | "rosepine";
export type FontId = "mono" | "firacode" | "jetbrains";

export interface ThemeColors {
    name: string;
    bg: string;
    text: string;
    primary: string;
    secondary: string;
    muted: string;
    error: string;
    success: string;
    system: string;
    panel: string;
    border: string;
}

// ============================================
// CONFIG TYPES
// ============================================

export interface SectionConfig {
    id: string;
    title: string;
    enabled: boolean;
    order: number;
}

export interface ContactLink {
    id: string;
    label: string;
    url: string;
}

export interface TechStackCategory {
    id: string;
    label: string;
    skills: string[];
}

export type SkillCategory = TechStackCategory;
