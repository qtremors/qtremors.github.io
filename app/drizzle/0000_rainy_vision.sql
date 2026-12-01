CREATE TABLE IF NOT EXISTS "Admin" (
	"id" text PRIMARY KEY DEFAULT 'main' NOT NULL,
	"passwordHash" text NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "GitHubDashboardCache" (
	"username" text PRIMARY KEY NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"fetchedAt" timestamp (3) DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL,
	"refreshingUntil" timestamp (3),
	"updatedAt" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "GitHubDashboardSnapshot" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"date" text NOT NULL,
	"payload" jsonb NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "GitHubDashboardSnapshot_username_date_key" ON "GitHubDashboardSnapshot" USING btree ("username","date");
--> statement-breakpoint
DROP TABLE IF EXISTS "Repo", "Settings", "Commit", "NewspaperEdition", "Activity", "Release";
