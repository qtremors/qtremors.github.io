# Tremors Changelogs

> **Project:** Tremors  
> **Version:** 3.0.0
> **Last Updated:** 01-12-2026

---

## [v3.0.0] - 01-12-2026

### Changed
- The portfolio is now a Next.js site at tremors.vercel.app; qtremors.github.io redirects every path there.
- The home page keeps the original portfolio look, with the projects section on it.
- New hero subtitle, about text, highlight chips, and contact text.
- The email address stays hidden until asked for, with Copy and Write Email.
- Projects are grouped into Android Apps, Developer Tools, Web & Desktop Apps, and Experiments.
- Each group shows one row until expanded; groups expand independently.
- Project cards open the landing page, else the live app, else a demo, else the repository.
- Card descriptions come from each repository's GitHub description.
- Card downloads open the releases page.
- Card previews use each project's own logo at a consistent size.
- Tech badges match each project's actual dependencies.
- Badge colors revised for contrast and distinction.
- Projects reranked within each group.
- An animated 404 page replaces the old GIF.
- The theme choice carries across every page.

### Added
- GitHub Dashboard: totals, trends per repository, a repository table, repository detail, recent activity, open issues and PRs, and contributions.
- The dashboard header links to its own sections.
- Live stars, downloads, and latest release on project cards.
- Daily refresh around midnight IST, saving each repository's stars, forks, downloads, views, and clones.
- Views and clones are kept beyond GitHub's 14 days.
- Terminal, an interactive command line; `/projects` lists the home page's projects by group.
- Nexus, a space scene that opens Work, Terminal, and Dashboard.
- Owner sign-in with refresh and private repositories, shown only to the owner.
- Playwright, Gemini, HTMX, and HTML-CSS-JS badges.
- Tremors Source License (TSL).

### Removed
- Project detail pages; old project links open the project's destination.
- The JS-free TUI; `/tui` opens the terminal.
- Version history pages; old links open the home page.
- MD and MD3 themes, grid and wave patterns, and fog, glass, and spotlight effects; OLED and light remain.
- Xcrape and PC Remote Control, now part of LocalGhost and Osyster.
- The console easter egg.

### Fixed
- Tech badge text contrast on light badge colors.
- Eonslate links after its rename from Earnslate.

---

## [Older Versions]

For older changelogs (v0.0.0 - v2.9.2), please see [CHANGELOG_ARCHIVE.md](CHANGELOG_ARCHIVE.md).
