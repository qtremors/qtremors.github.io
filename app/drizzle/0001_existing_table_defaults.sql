ALTER TABLE "Admin" ALTER COLUMN "updatedAt" SET DEFAULT now();
--> statement-breakpoint
ALTER TABLE "GitHubDashboardCache" ALTER COLUMN "updatedAt" SET DEFAULT now();
