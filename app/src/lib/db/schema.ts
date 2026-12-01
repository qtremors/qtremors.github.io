import { randomUUID } from "node:crypto";
import { pgTable, text, jsonb, timestamp, uniqueIndex, bigint, boolean } from "drizzle-orm/pg-core";
import type { DashboardData, DashboardSnapshot, StarHistory } from "../dashboard/types";

export const admin = pgTable("Admin", {
    id: text("id").primaryKey().default("main"),
    passwordHash: text("passwordHash").notNull(),
    createdAt: timestamp("createdAt", { precision: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3 }).notNull().defaultNow(),
});

export const dashboardCache = pgTable("GitHubDashboardCache", {
    username: text("username").primaryKey(),
    payload: jsonb("payload").$type<DashboardData | Record<string, never>>().notNull().default({}),
    fetchedAt: timestamp("fetchedAt", { precision: 3 }).notNull().default(new Date(0)),
    refreshingUntil: timestamp("refreshingUntil", { precision: 3 }),
    updatedAt: timestamp("updatedAt", { precision: 3 }).notNull().defaultNow(),
});

export const dashboardSnapshots = pgTable("GitHubDashboardSnapshot", {
    id: text("id").primaryKey().$defaultFn(randomUUID),
    username: text("username").notNull(),
    date: text("date").notNull(),
    payload: jsonb("payload").$type<DashboardSnapshot>().notNull(),
}, (table) => [uniqueIndex("GitHubDashboardSnapshot_username_date_key").on(table.username, table.date)]);

export const repositoryStars = pgTable("GitHubRepositoryStars", {
    repository: text("repository").primaryKey(),
    payload: jsonb("payload").$type<StarHistory>(),
    fetchedAt: timestamp("fetchedAt", { precision: 3 }).notNull().default(new Date(0)),
    refreshingUntil: timestamp("refreshingUntil", { precision: 3 }),
});

/** One row per repository per day: the numbers that GitHub only reports as "now". */
export interface RepositoryDailyPayload {
    stars: number;
    forks: number;
    downloads: number | null;
    latestDownloads: number | null;
    latestTag: string | null;
    releaseCount: number | null;
    issues: number | null;
    prs: number | null;
    /** Cumulative downloads per release, keyed by release id, so per-release growth can be charted. */
    releases: Record<string, { tag: string; downloads: number }>;
}

export const repositoryDaily = pgTable("GitHubRepositoryDaily", {
    id: text("id").primaryKey().$defaultFn(randomUUID),
    repository: text("repository").notNull(),
    date: text("date").notNull(),
    private: boolean("private").notNull().default(false),
    payload: jsonb("payload").$type<RepositoryDailyPayload>().notNull(),
}, (table) => [uniqueIndex("GitHubRepositoryDaily_repository_date_key").on(table.repository, table.date)]);

/** Daily views and clones. GitHub keeps only 14 days, so each run saves what it returns. */
export const repositoryTraffic = pgTable("GitHubRepositoryTraffic", {
    id: text("id").primaryKey().$defaultFn(randomUUID),
    repository: text("repository").notNull(),
    date: text("date").notNull(),
    views: bigint("views", { mode: "number" }).notNull().default(0),
    viewUniques: bigint("viewUniques", { mode: "number" }).notNull().default(0),
    clones: bigint("clones", { mode: "number" }).notNull().default(0),
    cloneUniques: bigint("cloneUniques", { mode: "number" }).notNull().default(0),
}, (table) => [uniqueIndex("GitHubRepositoryTraffic_repository_date_key").on(table.repository, table.date)]);

export const terminalPreferences = pgTable("TerminalRepositoryPreference", {
    id: bigint("id", { mode: "number" }).primaryKey(),
    hidden: boolean("hidden").notNull().default(false),
});
