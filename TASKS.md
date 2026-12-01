# Tremors Task Backlog

> **Version:** 3.0.0 | **Last Updated:** 2026-11-30

Two open maintenance tasks. Only unfinished work is listed.

## Security

- [ ] **SEC-0001 - Introduce a nonce-based Content Security Policy**
  - **Location:** `app/next.config.ts`; `app/src/app/layout.tsx`; `app/src/proxy.ts`.
  - **Current:** The policy permits inline scripts for Next.js rendering and theme initialization.
  - **Change:** Propagate a request nonce into rendering and script tags. Verify hydration and theme initialization before removing `unsafe-inline`.

- [ ] **MAINT-0001 - Update lint tooling when the braces advisory is fixed**
  - **Location:** `app/package.json`; `app/package-lock.json`.
  - **Current:** Next.js lint tooling includes the upstream braces advisory. Production dependencies are unaffected.
  - **Change:** Adopt a compatible patched stable dependency when available, then verify lint, the dependency audit, and the build.
