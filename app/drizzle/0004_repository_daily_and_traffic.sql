CREATE TABLE "GitHubRepositoryDaily" (
	"id" text PRIMARY KEY NOT NULL,
	"repository" text NOT NULL,
	"date" text NOT NULL,
	"private" boolean DEFAULT false NOT NULL,
	"payload" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "GitHubRepositoryTraffic" (
	"id" text PRIMARY KEY NOT NULL,
	"repository" text NOT NULL,
	"date" text NOT NULL,
	"views" bigint DEFAULT 0 NOT NULL,
	"viewUniques" bigint DEFAULT 0 NOT NULL,
	"clones" bigint DEFAULT 0 NOT NULL,
	"cloneUniques" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "GitHubRepositoryDaily_repository_date_key" ON "GitHubRepositoryDaily" USING btree ("repository","date");--> statement-breakpoint
CREATE UNIQUE INDEX "GitHubRepositoryTraffic_repository_date_key" ON "GitHubRepositoryTraffic" USING btree ("repository","date");