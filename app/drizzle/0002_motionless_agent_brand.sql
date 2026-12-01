CREATE TABLE "GitHubRepositoryStars" (
	"repository" text PRIMARY KEY NOT NULL,
	"payload" jsonb,
	"fetchedAt" timestamp (3) DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL,
	"refreshingUntil" timestamp (3)
);
