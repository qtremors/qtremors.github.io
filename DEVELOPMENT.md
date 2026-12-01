# Tremors - Developer Documentation

> Architecture, setup, implementation notes, and verification guidance for the Tremors website.

**Version:** 3.0.0 | **Last Updated:** 2026-12-01
**Scope:** Website development, GitHub integration, owner access, database maintenance, and deployment.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Local Development](#local-development)
- [Naming Conventions](#naming-conventions)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Configuration](#configuration)
- [Security Practices](#security-practices)
- [Error Handling](#error-handling)
- [Testing](#testing)
- [Deployment](#deployment)
- [Project Auditing & Quality Standards](#project-auditing--quality-standards)
- [Troubleshooting](#troubleshooting)
- [Maintenance Notes](#maintenance-notes)

---

## Architecture Overview

Tremors follows a **Next.js App Router** architecture with a static personal home and a server-backed GitHub dashboard:

```mermaid
graph TD
    A[Frontend: Next.js, React 19, Tailwind 4] -->|Same-origin requests| B[Node.js Route Handlers]
    B -->|Drizzle queries| C[PostgreSQL]
    B -->|Authenticated API requests| D[GitHub API]
    B -->|Anonymous public calendar| E[GitHub Profile]
```

The project is organized with:
- **Frontend**: Server-rendered personal content and interactive dashboard controls, charts, and owner sign-in.
- **Backend**: Route handlers for authentication and cached GitHub data. The browser never receives the GitHub token.
- **Database**: Owner credentials, a public dashboard cache, and daily public observations.

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Next.js App Router** | Static rendering for Home and route handlers for server-only integration. |
| **Drizzle ORM** | Typed PostgreSQL queries, explicit SQL migrations, and a small connection pool. |
| **Custom Auth** | PBKDF2 password hashing and HMAC-signed sessions for a single owner. |
| **Tailwind CSS 4** | Utility styling alongside shared CSS for layout, themes, and charts. |

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 24, npm |
| Framework | Next.js 16 App Router, React 19 |
| UI | Tailwind CSS 4, shared CSS, system fonts, Lucide icons |
| Motion | Framer Motion and tsParticles for Nexus |
| Data | PostgreSQL, Drizzle ORM, node-postgres |
| Charts | SVG and the public GitHub contribution calendar |
| Verification | TypeScript 6, ESLint, Vitest, Testing Library, jsdom |

Dependency versions are pinned in `app/package.json` and `app/package-lock.json`.

---

## Project Structure

```
tremors/
├── app/
│   ├── src/
│   │   ├── app/              # Home, Dashboard, Terminal, Nexus, and API routes
│   │   ├── components/       # Shared UI, providers, and Nexus compatibility
│   │   ├── content/          # Evergreen personal writing
│   │   ├── lib/              # Authentication, dashboard logic, and database schema
│   │   ├── __tests__/        # Unit, component, and route tests
│   │   └── proxy.ts          # Authentication attempt limiting
│   ├── drizzle/              # SQL migrations and metadata
│   ├── public/               # Static assets
│   ├── .env.example          # Environment variable template
│   ├── drizzle.config.ts     # Migration configuration
│   └── next.config.ts        # Next.js configuration
├── README.md                 # User-facing documentation
├── DEVELOPMENT.md            # This file
├── CHANGELOG.md              # Version history
├── TASKS.md                  # Implementation tasks and backlog
└── LICENSE.md                # License terms
```

---

## Local Development

### Requirements

- Node.js 24.15 or newer within the 24.x series.
- npm and a PostgreSQL database.
- A server-side GitHub token is recommended for API limits and required for private repository access.

### Setup

```bash
git clone https://github.com/qtremors/qtremors.github.io.git
cd qtremors.github.io/app
npm ci
cp .env.example .env.local
```

Set the values described in [Environment Variables](#environment-variables), then initialize the database and start the website:

```bash
npm run db:migrate
npm run dev
```

Open **http://localhost:3000**. Run commands from `app/`. Review the initial migration before applying it to an existing database; it removes retired content tables.

### Owner Access

Open `/terminal`, enter the configured `ADMIN_SECRET` trigger word, then enter the existing owner password. On first setup, the trigger opens the password creation form. There are no shared demo credentials.

The trigger word does not reset an existing password. Owner controls appear after the session is verified; see [Authentication](#authentication) for the cookie and API contract.

---

## Naming Conventions

> Names should be self-documenting. A reader should understand what a file, function, or component does without opening it.

### Files & Directories

| Type | Convention | Example |
|------|-----------|------------------|
| **Pages / Routes** | `kebab-case` directory | `app/dashboard/page.tsx` |
| **Components** | `PascalCase.tsx` | `SiteHeader.tsx`, `DashboardCharts.tsx` |
| **Hooks** | `camelCase` with `use` prefix | `useTheme()` in `ThemeProvider.tsx` |
| **Utilities / Lib** | Descriptive `kebab-case.ts` | `github-client.ts`, `analytics.ts` |
| **Config** | Tool-specific name | `drizzle.config.ts`, `next.config.ts` |
| **Tests** | `kebab-case.test.ts` | `dashboard-cache.test.ts`, `auth.test.ts` |
| **API Routes** | `kebab-case/route.ts` | `api/dashboard/route.ts` |

### Functions & Methods

| Prefix | Purpose | Example |
|--------|---------|---------|
| `get` / `load` | Retrieve data | `getPublicDashboard()`, `loadGitHubDashboard()` |
| `set` / `update` | Modify state | `setAdminCookie()`, `setTheme()` |
| `verify` / `validate` | Validation | `verifyAdminCookie()`, `validateCsrf()` |
| `handle` | Event handler | `handleRefresh()`, `handleLogin()` |
| `format` / `parse` | Transform | `parseContributionCalendar()` |
| `clear` / `delete` | Remove | `clearAdminCookie()` |

### Database Models & Fields

| Type | Convention | Example |
|------|-----------|---------|
| **Tables** | `PascalCase` names | `Admin`, `GitHubDashboardCache`, `GitHubDashboardSnapshot` |
| **Fields** | `camelCase` | `fetchedAt`, `refreshingUntil`, `passwordHash` |
| **IDs** | Explicit primary keys | Owner `main`, cache `username`, snapshot UUID |

---

## Database Schema

### Models Overview (5 total)

| Model | Purpose | Key Fields |
|-------|---------|------------|
| **Admin** | Single-owner authentication | `id`, `passwordHash`, `createdAt`, `updatedAt` |
| **GitHubDashboardCache** | Public payload and refresh coordination | `username`, `payload`, `fetchedAt`, `refreshingUntil` |
| **GitHubDashboardSnapshot** | Daily public observations | `id`, `username`, `date`, `payload` |
| **GitHubRepositoryStars** | Public per-repository star history and refresh coordination | `repository`, `payload`, `fetchedAt`, `refreshingUntil` |
| **TerminalRepositoryPreference** | Original terminal hide/show preferences | `id`, `hidden` |

### Relationships

```mermaid
erDiagram
    GitHubDashboardCache ||--o{ GitHubDashboardSnapshot : username
    Admin {
        text id PK
        text passwordHash
    }
```

> Note: The cache and snapshots are logically related by username, without a foreign key. Owner authentication is independent.

### Migrations

```bash
# Run pending migrations
npm run db:migrate

# Generate a migration after editing src/lib/db/schema.ts
npm run db:generate

# Apply schema changes directly to a disposable development database
npm run db:push
```

Review SQL before applying it. The initial migration adopts the three current tables and removes the obsolete `Repo`, `Settings`, `Commit`, `Activity`, `Release`, and `NewspaperEdition` tables. The second migration supplies timestamp defaults for adopted tables. Use a backup before applying these migrations to another existing database.

The third migration adds the public star-history cache without changing existing owner credentials or dashboard data.

The fourth migration restores persistent terminal repository visibility preferences. These affect terminal project listings; Dashboard continues to cover all loaded repositories.

### Indexes

| Table | Column(s) | Type | Purpose |
|-------|-----------|------|---------|
| `Admin` | `id` | Primary key | Single-owner lookup |
| `GitHubDashboardCache` | `username` | Primary key | Cache lookup and refresh lease |
| `GitHubDashboardSnapshot` | `id` | Primary key | Snapshot identity |
| `GitHubDashboardSnapshot` | `username, date` | Unique | One observation per account per UTC day |
| `GitHubRepositoryStars` | `repository` | Primary key | Public repository history cache and refresh lease |
| `TerminalRepositoryPreference` | `id` | Primary key | GitHub repository ID for terminal visibility |

---

## API Reference

### Authentication

| Detail | Value |
|--------|-------|
| **Method** | HMAC-signed session cookie |
| **Cookie** | `admin_session` (HttpOnly, Secure in production, SameSite=Strict) |
| **Lifetime** | 24 hours |
| **CSRF** | Exact Origin/Referer validation for mutating requests |

### Rate Limiting

| Route / Operation | Limit | Window |
|---|---|---|
| `POST /api/auth` | 10 attempts per IP per process | 15 minutes |
| Owner public refresh | Cached result reused within cooldown | 1 minute |
| Shared public refresh lease | One refresh claimant across app instances | 3 minutes |

Authentication throttling returns `429` with `Retry-After`. Refresh failures use a retry cooldown; known GitHub rate-limit reset times extend it. Authentication attempt counters are process-local, so they reset on restart.

### Endpoints

#### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/auth` | No | Check owner setup and session status |
| `POST` | `/api/auth` | Trigger word | Original terminal contract: `{ username: "your trigger word" }` opens the password/setup prompt without signing in |
| `POST` | `/api/auth` | Password or setup secret | `action: "login"` with password, or `action: "setup"` with `setupSecret` and a new password of at least 12 characters |
| `POST` | `/api/auth/logout` | Owner | Clear the current session |
| `GET` | `/api/auth/check` | No | Original terminal session check |
| `POST` | `/api/auth` | Owner | `action: "changePassword"` requires the current password and a new password of at least 12 characters |

Setup requires `ADMIN_SECRET` and succeeds only when no owner exists. `/terminal` accepts the existing trigger word before prompting for the existing password. The trigger alone never grants owner access; the original password hash and signed session format remain compatible. Dashboard owner controls and the original rotating logo ring appear only after a verified owner session.

#### Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/dashboard?refresh=1` | Owner | Request a public data refresh, subject to cache cooldown and lease |
| `GET` | `/api/dashboard?private=1` | Owner | Load public and accessible private repositories into a separate short-lived memory cache |
| `PATCH` | `/api/admin/repos` | Owner | Original terminal hide/show contract: `{ id, hidden }` |

Private results are never written to the public cache or daily history.

#### Public

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/dashboard` | No | Read cached public GitHub metrics, contribution calendar, and daily observations |
| `GET` | `/api/dashboard/stars?repo=NAME` | No for public; owner for `private=1` | Weekly star additions for a repository in the selected dashboard |

---

## Environment Variables

> [!CAUTION]
> Never commit `.env` files. Use `.env.example` with placeholder values and ensure `.env` is listed in `.gitignore`.

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| `GITHUB_USERNAME` | GitHub account to monitor; defaults to `qtremors` | `qtremors` |
| `DATABASE_URL` | Pooled PostgreSQL connection for the dashboard and owner account | `postgresql://...` |
| `AUTH_SECRET` | Stable production session signing key, at least 32 random characters | Generate locally |
| `ADMIN_SECRET` | Existing owner trigger word; also required for first setup | Keep the configured value |

`ADMIN_SECRET` is the trigger word, not the owner password. Configure `AUTH_SECRET` consistently across instances so sessions survive restarts.

### Optional

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL_UNPOOLED` | Direct migration connection | Falls back to `DATABASE_URL` |
| `GITHUB_TOKEN` | Server-only token; strongly recommended for API limits and required for private access. Views and clones need repository permission **Administration: read** | Unauthenticated API access |
| `CRON_SECRET` | Secret Vercel Cron sends to `/api/cron/refresh`; the route refuses every call without it | Daily refresh disabled |
| `NEXT_PUBLIC_SITE_URL` | Optional exact origin accepted by CSRF validation | Request origin |
| `NEXT_PUBLIC_URL` | Additional optional exact origin accepted by CSRF validation | Request origin |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public home-page contact address, compiled at build time | Value in `.env.example` |

---

## Configuration

### Security (next.config.ts)

| Setting | Default | Description |
|---------|---------|-------------|
| `Content-Security-Policy` | Same-origin sources | Allows inline Next.js scripts/styles; development also allows eval. |
| `X-Frame-Options` | DENY | Prevents framing. |
| `X-Content-Type-Options` | nosniff | Prevents MIME sniffing. |
| `Strict-Transport-Security` | Two years | Includes subdomains and preload. |
| `Permissions-Policy` | Camera, microphone, geolocation disabled | Limits unused browser capabilities. |

### Dashboard Cache

Public dashboard data has a 15-minute cache in memory and PostgreSQL. Stale saved data returns immediately while a background refresh runs. In-flight requests are coalesced, and a database lease coordinates refreshes between instances. Private results use a separate one-minute process cache. History displays up to 180 recorded daily observations; it does not reconstruct earlier trends.

Partial refreshes merge successful fields with saved values for failed requests and do not create daily snapshots. Stale memory remains available during database outages, with a one-minute database retry cooldown. While a refresh is pending, the dashboard rechecks at 5, 10, 20, 30, 45, and 60 seconds, then stops; these reads preserve the selected tab and filters and never force GitHub refreshes.

REST refresh requests send saved ETags and reuse unchanged response bodies on HTTP 304, retaining pagination links and current rate-limit headers. This process-only response cache is isolated by token and API representation, limited to 8 MiB and 256 responses, excludes bodies above 512 KiB, and expires entries after six hours. Raw private responses never enter PostgreSQL.

### Daily Refresh and History

`vercel.json` schedules `/api/cron/refresh` at `30 18 * * *` (UTC), which is midnight IST; on the Hobby plan Vercel may start it anywhere within that hour. The route requires `Authorization: Bearer <CRON_SECRET>`. Each run refreshes the public dashboard, then saves one `GitHubRepositoryDaily` row per repository per day (stars, forks, downloads, downloads per release, latest release, issues, pull requests). Private repositories are saved with `private = true` and are returned only to the signed-in owner. Successful public refreshes from visits or the owner's Refresh button also save the day.

Traffic comes from GitHub's views and clones endpoints, which keep only 14 days, so each run upserts every day GitHub returns into `GitHubRepositoryTraffic`; history accumulates past 14 days. Without the token's Administration permission GitHub answers 403 and traffic shows as unavailable.

`/api/dashboard/history` serves both tables (private rows only for the owner). `src/lib/dashboard/trends.ts` turns them into chart series, 30-day changes, and 14-day traffic totals; it is pure and unit-tested.

### Repository Activity

Recents shows the latest five updates and retains up to 100 public records inside the existing dashboard cache payload. Refreshes compare stars, existing release downloads, and open-thread reply counts with the previous observation. Count changes use detection time; the first observation never invents increases. Repository events and issue-comment endpoints cover owned repositories independently of watch subscriptions, including closed issues and merged PRs. Activity requests use two workers, at most three pages per endpoint, and a shared 15-second budget. They overlap the previous observation by six hours for delayed events, or use seven days on the first load. Discussion-enabled repositories also query the ten most recently updated discussions, their latest twenty comments and five replies per comment, subject to token access. Feed failures preserve metrics and display a partial-activity notice. These bounded feeds are not a complete audit log or live notification stream. Private records remain in the separate process cache and reset on restart.

### Repository Insights and Charts

Repository insights link stars, forks, total release downloads, and the designated latest stable release to GitHub. Each published release has a clickable download bar. Open issues and PRs are fetched with full pagination and can be searched or filtered across loaded repositories.

When a repository has published releases but no designated stable release, its latest download count falls back to the newest published release, including prereleases.

Star history loads on selection from GitHub's weekly history endpoint. Public results are cached for six hours, invalidated when the dashboard's star count changes after a one-minute cooldown, and protected by a shared refresh lease. Failures preserve saved data and respect retry/reset cooldowns. Private histories stay in process memory for one minute. Weekly/cumulative additions can differ from current stars after removals.

The contribution calendar is fetched anonymously from the public GitHub profile, independent of token permissions. Its actual daily counts and intensity levels are preserved. Language colors come from the checked-in GitHub Linguist mapping, with its MIT license alongside it.

### Website and Terminal

Home and Dashboard share one header and use system fonts. OLED is the default theme, and the choice is stored as `theme_pref`. Nexus source files and assets remain intact, with a compatibility adapter for current tsParticles. Home, Dashboard, and Terminal link to each other through the header or terminal status bar. Terminal also retains the original Ctrl+backtick shortcut. The favicon uses `/alien.svg`, with a matching ICO fallback. Legacy `/stats` redirects to Dashboard, `/news` to Dashboard Activity, `/tui` to Terminal, and `project.html?id=...` to the project's destination. The static site's `/system` pages and other retired content modes redirect Home. Terminal and Nexus loading and error screens are plain pages without a header.

### Home Page

`src/app/(site)/page.tsx` is the portfolio. It is static and revalidates hourly. `src/lib/home-data.ts` joins `src/content/projects.json` with the dashboard's saved snapshot (`getCachedPublicDashboard`) for each repository's description, stars, downloads, and latest release. It never calls GitHub, so the page renders from `projects.json` alone when no snapshot exists. The terminal's `/projects` reads the same JSON through `src/lib/portfolio.ts`, and `TECH_STACK` in `src/config/site.ts` feeds both the home page and `/techstack`.

#### Adding a Project

Add an entry to `src/content/projects.json`. The home page and the terminal both read it.

```json
{
  "id": "arcile",
  "title": "Arcile",
  "category": "android",
  "status": "beta",
  "image": "assets/arcile-preview.svg",
  "description": "One or two lines.",
  "badges": ["tech-kotlin", "tech-android"],
  "website": "https://qtremors.github.io/arcile/",
  "download": "https://github.com/qtremors/arcile/releases/latest",
  "repo": "https://github.com/qtremors/arcile"
}
```

`category` is `android`, `tools`, `apps` or `experiments`. `status` (`beta`, `wip`, `poc`, `archive`), `website` (landing page), `live` (the running app or site), `demo` (a cut-down stand-in) and `download` are optional. The repository's GitHub description replaces `description` once the dashboard has saved it.

### GitHub Pages

The repository is also the `qtremors.github.io` user site. GitHub Pages serves `docs/` (main branch, `/docs`), which only redirects every path to the same path on tremors.vercel.app.

Terminal uses the original full-screen interface, command handlers, keyboard controls, history, selectors, CRT/shake effects, and inline admin menus. Its default palette matches the OLED website theme. Its original data contract is adapted to the shared cache, and hide/show preferences persist independently. Password submissions bypass command autocomplete and preserve whitespace.

Terminal startup reads saved dashboard data only. If unavailable, the shell and owner password prompt remain usable with empty repository data and an explanatory notice. The advertised neofetch, fortune, and cowsay commands have local implementations. Component tests exercise refresh transitions with jsdom; no browser automation is required.

Local development permits `127.0.0.1` as an additional dev asset origin. CSRF checks preserve the actual request Host authority as well as NextURL's normalized origin, with exact scheme, hostname, and port matching.

### Toolchain

Next.js and its ESLint configuration use matching versions. ESLint 9.39.5 and TypeScript 6.0.3 remain pinned because the current Next lint plugin peer ranges reject newer majors. Builds use two workers, and tests use one.

---

## Security Practices

### Input Validation & Sanitization

- Validate authentication actions, password lengths, and setup secrets in the route handler.
- Validate exact origins for mutating requests; authentication attempt limiting runs through the Node.js proxy.
- Restrict GitHub pagination requests to the expected API origin.
- Validate contribution dates, contiguous days, counts, and intensity levels before displaying the calendar.

### Authentication & Authorization

- Authentication uses a **single-owner account** and **HMAC-SHA256-signed sessions**.
- Store sessions in **HttpOnly cookies**, with Secure enabled in production and SameSite=Strict.
- Require owner verification for manual refresh and private repository access.
- Allow first setup only with the configured secret and no existing owner.

### Sensitive Data Handling

- Read the GitHub token and database credentials only on the server.
- Hash passwords with **PBKDF2-SHA512**, a random salt, and 100,000 iterations.
- Use timing-safe comparisons for password hashes, session signatures, and setup secrets.
- Keep private GitHub results out of public database payloads, history, and shared responses.

### CORS Policy

| Setting | Value |
|---------|-------|
| **Allowed origins** | Same request origin plus explicitly configured exact origins for CSRF validation |
| **Credentials** | HttpOnly, SameSite=Strict session cookie |
| **Cross-origin API access** | No permissive CORS response headers |

### Dependency Auditing

```bash
# Check the full dependency tree
npm audit

# Check production dependencies separately
npm audit --omit=dev
```

Review fixes before changing dependencies. Track unresolved upstream development-tool advisories in [TASKS.md](TASKS.md).

---

## Error Handling

### Server-Side

| Layer | Strategy |
|-------|----------|
| **Route handlers** | JSON error responses with appropriate status codes |
| **Proxy** | Authentication throttling returns `429` and `Retry-After` |
| **Database** | Drizzle transactions for cache and snapshot writes; bounded PostgreSQL connection pool |
| **External services** | Last saved public dashboard remains available when a refresh fails or is incomplete |

### Client-Side

| Layer | Strategy |
|-------|----------|
| **API calls** | Abortable dashboard requests and visible loading/error states |
| **Forms** | Inline owner sign-in and setup errors |
| **Global** | App Router `error.tsx` and `global-error.tsx` |
| **Nexus** | Existing mode error boundary retained |

---

## Testing

### Running Tests

```bash
# All focused tests
npm test

# Specific test file
npm test -- src/__tests__/auth.test.ts

# Static checks and production build
npm run typecheck
npm run lint
npm run build
```

Run commands from `app/`. Run production builds serially to limit resource use.

### Test Coverage

| Category | Coverage |
|----------|----------|
| `src/__tests__/auth.test.ts` | Password hashing and session validation |
| `src/__tests__/dashboard.test.ts` | Analytics, metrics, and language colors |
| `src/__tests__/dashboard-access.test.ts` | Owner-only operations and public/private route separation |
| `src/__tests__/dashboard-cache.test.ts` | Warm caches, background refresh, coalescing, retry cooldowns, and private isolation |
| `src/__tests__/recent-activity.test.ts` | Detected changes, GitHub links, deduplication, private isolation, and the five-event list |
| `src/__tests__/dashboard-ui.test.ts` | Star-graph reloads, bounded refresh checks, cancellation, and preserved filters |
| `src/__tests__/dashboard-merge.test.ts` | Partial refreshes, successful zeros, removed repositories, and private isolation |
| `src/__tests__/repository-activity.test.ts` | Closed-thread replies, discussion links, feed failures, and review actions |
| `src/__tests__/conditional-github.test.ts` | ETags, pagination, current rate headers, token isolation, and rejected foreign hosts |
| `src/__tests__/terminal-data.test.ts` | Terminal startup with missing cached data or unavailable preferences |
| `src/__tests__/contributions.test.ts` | Calendar counts, levels, date continuity, and malformed responses |
| `src/__tests__/star-history*.test.ts` | Weekly history pagination, cache leases/cooldowns, and public/private access |
| `src/__tests__/auth-route.test.ts` | Original trigger contract, password login, setup protection, and exact loopback origins |
| `src/__tests__/terminal-commands.test.ts` | Restored command handlers, selectors, permission checks, and repository opening |

The suite covers authentication, public/private access, cache failures, partial refreshes, conditional requests, activity parsing, contribution charts, and terminal commands. Component tests use jsdom to verify refresh transitions, star-chart updates, filter preservation, and cancellation without browser automation.

---

## Deployment

### Vercel Deployment

1. **Project**: Use `app/` as the project root.
2. **Database**: Configure PostgreSQL and review the migration SQL.
3. **Environment**: Set database, GitHub, session, setup, and optional public variables.
4. **Migrations**: Apply `npm run db:migrate` using the intended database connection.
5. **Cron**: Set `CRON_SECRET`; Vercel reads the schedule from `vercel.json`.
6. **Build**: Use the production build command and verify owner sign-in after deployment.

```bash
# Production Build
npm run build
```

Migrations are explicit and do not run automatically during the production build.

### Production Checklist

- [ ] Set a stable `AUTH_SECRET` and a private first-setup `ADMIN_SECRET`.
- [ ] Configure `DATABASE_URL` and a server-only `GITHUB_TOKEN` with suitable repository permissions.
- [ ] Review and apply migrations against the intended database.
- [ ] Set optional public origins to exact deployed origins, without paths.
- [ ] Verify Home, cached Dashboard, owner login, private access, and Nexus.

### Health Check

| Endpoint | Expected | Description |
|----------|----------|-------------|
| `GET /` | `200 OK` | Static personal home renders without a database query |
| `GET /api/auth` | `200 OK` | Owner setup and session status; requires database access |
| `GET /api/dashboard` | `200 OK` | Public cached dashboard; first load needs a successful refresh |

### Rollback

```bash
# Vercel: revert to a compatible previous deployment
vercel rollback
```

Database rollback requires a reviewed migration or restoration from a database backup. The initial cleanup drops legacy tables, so an older application expecting them requires a matching database backup.

---

## Project Auditing & Quality Standards

> A structured approach to ensuring the project is correct, secure, and maintainable.

### System Understanding

Before making significant changes, ensure a deep understanding of:
- **Core Architecture**: Workflows, data flow, and overall purpose.
- **Implicit Design**: Assumptions and hidden coupling between components (e.g. CSRF handling, Auth signing secrets).
- **Edge Cases**: Unintended behaviors and alternative use cases.

### Audit Categories

Evaluate changes and existing code against these dimensions:

| Category | Focus Areas |
|----------|-------------|
| **Correctness** | Logical errors, edge-case failures, silent failures, data integrity |
| **Security** | Vulnerabilities, auth flaws, input weaknesses, sensitive data exposure |
| **Performance** | Algorithm efficiency, query optimization, resource overuse (CPU/RAM) |
| **Architecture** | Bottlenecks, tight coupling, structural mismatches, scalability |
| **Maintainability** | Readability, naming consistency, technical debt, dead code |
| **Documentation** | Accuracy, completeness, implementation-spec matching |
| **Infrastructure** | Environment config, deployment risks, secret management |

### General Anomalies

Identify and resolve anything that is:
- **Confusing**: Inconsistent or unjustified logic.
- **Out of place**: Contextually surprising behavior.
- **Undocumented**: Implicit assumptions that aren't spelled out.

### Reporting Process

- All audit findings must be added to [TASKS.md](TASKS.md).
- Ensure entries are **Clear**, **Actionable**, and **Concisely described**.
- Avoid vague statements; provide concrete context and impact.

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| **Database connection error** | Check PostgreSQL credentials and pooled/direct connection configuration. |
| **GitHub rate limit** | Verify the server token is configured and has access. Inspect the dashboard cache status and reset time; repeated refreshes respect cooldowns. |
| **Owner login fails** | Enter the configured `ADMIN_SECRET` trigger word, then the existing password. Check cookies and a consistent `AUTH_SECRET`; the trigger does not reset the account. |
| **Private repositories missing** | Sign in and verify token permissions and access to the intended account. |
| **Calendar unavailable** | The public GitHub profile response may be unavailable or changed. Saved data remains visible when available. |
| **Short history** | Observations start when complete public snapshots are recorded, once per UTC day. |

### Debug Mode

Run locally with development logging enabled.

```bash
npm run dev
```

---

## Maintenance Notes

- Keep application and lockfile versions aligned. Record completed version changes in [CHANGELOG.md](CHANGELOG.md); no separate release notes are maintained.
- Keep [TASKS.md](TASKS.md) limited to unfinished work, with source locations and a concrete intended change.
- Preserve historical changelog entries, Nexus interactions, and existing owner credentials during maintenance.
- Keep visitor-facing information in [README.md](README.md) and technical instructions in this document.
- Review schema changes and migrations before applying them. A website rollback does not restore dropped database tables.

---

<p align="center">
  <a href="README.md">← Back to README</a>
</p>
