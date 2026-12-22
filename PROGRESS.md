# Runway Progress

## Decisions

- Runtime versions: Node.js 24.21.0 and npm 11.19.0.
- Framework version: Next.js 16.3.8.
- Used `eslint .` because this Next.js version does not provide `next lint`.
- Installed Vitest 4.1.11 because Vitest 5.0.3 requires newer Node type definitions than the generated Next.js scaffold.
- Initialized shadcn/ui with its current default `base-nova` preset; removed the automatically generated sample button so no shadcn components are included.
- Configured production builds to use Next.js webpack mode because Turbopack's CSS worker cannot bind its internal port in the project environment.
- `agentRules: false` in `next.config.ts` is kept on purpose. It stops `next dev` from modifying the required `AGENTS.md` or generating `CLAUDE.md`. It does not affect the deployed app. The Orchestrator confirmed keeping it.
- Supabase browser and server clients live in `src/lib/db`, matching the project layout. The Supabase CLI installed and ran without requiring install-script approval, so no package scripts were approved.
- Sessions store assignment-level work totals, while `session_steps` stores each step touched in that session with its before-and-after progress. This preserves one session across multiple steps without duplicating session totals.
- Live Vercel URL: https://runway-xi-ten.vercel.app
- Canonical site URLs come from `NEXT_PUBLIC_SITE_URL`; the custom-domain value is `https://runway.mrajkotwala.com`, while `APP_URL` remains a reminder-email fallback during cutover.
- Reminder email sender identity comes only from `RESEND_FROM`, defaulting to the Resend onboarding sender. After `mrajkotwala.com` is verified in Resend, set `RESEND_FROM` in Vercel to an address on that domain, such as `runway@mrajkotwala.com`.
- Vercel functions are configured for `sfo1`, the closest function region to the Supabase `us-west-1` project. If the deployment plan does not honor the file setting, use Project Settings → Functions → Function Region.
- The root layout reads the theme cookie before rendering. This makes every route dynamic, including public pages, but adds only a local cookie read and no network round trip.

## Known issues

- npm audit reports 9 high findings from one braces advisory. No non-breaking fix exists. The only fixes are forced major downgrades of shadcn and eslint-config-next, which were not applied. Moving shadcn to devDependencies reduced the runtime audit result to 0 high findings.

## Manual checks

- [x] Live Canvas import: fetch, import selected, fetch again shows Already imported, changed date shows Update and is never auto-applied. (verified by Mufaddal, 2026-10-12)
- [x] Canvas link stored as ciphertext in settings.canvas_feed_url_encrypted (looks like gibberish, plain column gone). (verified by Mufaddal, 2026-10-12)
- [x] Blocks appear on the phone's Google Calendar (Runway calendar). (verified by Mufaddal, 2026-10-12)
- [x] Replanning 3 times live leaves no duplicate events. (verified by Mufaddal, 2026-10-12)
- [x] Main (primary) calendar is untouched. (verified by Mufaddal, 2026-10-12)
- [x] Week page shows planned blocks in class colors next to gray events. (verified by Mufaddal, 2026-10-12)
- [x] Replan button works and the warning banner reads in plain words. (verified by Mufaddal, 2026-10-12)
- [x] Saving steps, adding/editing/done/drop/restore, and Canvas import each trigger a replan. (verified by Mufaddal, 2026-10-12)
- [x] Regenerate is disabled once steps are scheduled. (verified by Mufaddal, 2026-10-12)
- [x] Deleting a step that has only future planned blocks works. (verified by Mufaddal, 2026-10-12)
- [ ] Second check-in the same day updates the session instead of duplicating.
- [ ] Slow progress at check-in pushes remaining work later.
- [ ] Classes page shows live pace.
- [ ] /checkin shows today's blocks grouped by assignment with minutes prefilled.
- [ ] Percent picker can't go below the saved value.
- [ ] Log other work adds an unscheduled assignment.
- [ ] All steps done prompt appears and Mark done works.
- [ ] Reminder email arrives around 11:30 PM (within the window the plan allows).
- [ ] Next morning an unchecked day shows as missed and the work moved to later days.
- [ ] Cron route without the secret returns 401 on the live site.
- [ ] Vercel Cron jobs listed in the project dashboard.
- [ ] Rough day shows "Moved ... to later days" and Undo restores the plan live.
- [ ] Days off: add a travel day, blocks move off it; remove it, plan returns.
- [ ] Run supabase/tests/run_all_rollback.sql in the Supabase SQL Editor and confirm RUNNER REPORT shows 0 failed (owner: Mufaddal).
- [ ] Theme System/Light/Dark works and persists after reload, no flash
- [ ] Sidebar nav, Check in badge and sync status look like the mockup
- [ ] Nothing that worked before broke: check-in save, replan, import, step save
- [ ] Week page matches its mockup in light and dark (calendar, now line, Today panel, banner)
- [ ] Check in matches its mockup in light and dark and saves exactly as before
- [ ] Signed-out landing, /login, /privacy match the mockup in light and dark
- [ ] Assignments, plan editor, Import, Classes (Color popover) and Settings (Appearance) match their mockups in light and dark on the live site
- [ ] Theme persists after reload on every page
- [ ] Tabs feel instant on the live site (measure in Vercel Logs: before vs after per page)
- [ ] Theme choice survives reload, new tab, sign out and in
- [ ] New font and bigger type look right on every page, light and dark
- [ ] Assignments: Overdue first, one action plus a ⋯ menu per row
- [ ] Settings: one label per duration with hours and minutes side by side, saves exactly as before
- [ ] Shortfall banner shows at most 3 lines then +N more
- [ ] Week looks calm with real data (merged blocks, quiet events, +N lanes, faded past days)
- [ ] The duplicate [MMW 14] event: SQL result read and cause identified
- [ ] Sign-in, Google connect and the reminder email work on runway.mrajkotwala.com
- [ ] The old vercel.app link redirects to the new domain
- [ ] Theme choice survives reload
- [ ] Landing page: runway.mrajkotwala.com shows the public website, and the scroll animation is smooth on a laptop and a phone
- [ ] Sign-in from /login lands on Week, and /login goes straight to Week when already signed in
- [ ] Assignments ⋯ menu shows Edit, Done and Drop fully, including on the last row of a short card
- [ ] Week ⋯ menu and the Classes Color popover also open fully

## Phase 6.6 performance audit

Counts are sequential network/database stages on the critical response path, not elapsed time. They include the shared proxy owner-auth round trip. Queries in one `Promise.all` count as one stage; layout and page rendering can overlap, so the route count uses the longer branch. Counts assume the normal one-page Google Calendar response when relevant.

### BEFORE

| Page | Sequential round trips BEFORE | Notes |
| --- | ---: | --- |
| Shared layout | 3 | Proxy owner auth → layout owner auth → blocks for the Check in badge and `google_connection` status in parallel. The layout owner auth repeated the page owner auth. |
| `/week` | 5 | Proxy auth → settings gate owner auth → required settings → repeated page owner auth → six parallel reads: connection, fixed events, blocks, planning metadata, active assignments, and rough day. After rendering, the client stale-sync action repeated auth, then read connection and token, exchanged OAuth credentials, listed each chosen calendar in sequence, read existing fixed events, wrote the diff, updated last sync, and always refreshed. |
| `/assignments` | 6 | Proxy auth → gate owner auth → required settings → repeated page owner auth → classes and assignments in parallel → dependent steps and null-spec assignment IDs in parallel. |
| `/assignments/[id]/breakdown` | 8 | Proxy auth → gate owner auth → required settings → repeated page owner auth → assignment → class → steps → dependent session-step and block checks in parallel. |
| `/assignments/import` | 3 | Proxy auth → gate owner auth → required settings. The layout separately repeated owner auth and its optional reads. |
| `/classes` | 5 | Proxy auth → gate owner auth → required settings → repeated page owner auth → classes, assignments, and sessions in parallel. |
| `/settings` | 13 | Proxy auth → page owner auth → settings → Canvas status → Google connection → blocked days → ensure-calendar connection → token row → OAuth token exchange → calendar list → repeated token row → repeated OAuth exchange → repeated calendar list. Google blocked the whole page. |
| `/checkin` | 7 | Proxy auth → gate owner auth → required settings → repeated page owner auth → assignments and classes in parallel → dependent steps and sessions in parallel → dependent blocks. |

### AFTER

| Page | Sequential round trips AFTER | Notes |
| --- | ---: | --- |
| Shared layout | 3 | Proxy auth → one request-cached render owner auth → parallel badge and sync-status reads. The owner and Supabase client are shared with the page; optional failures still leave the shell usable. |
| `/week` | 4 | Proxy auth → cached owner auth → required settings → six parallel page reads. The same connection/token/OAuth/calendar-list/fixed-event diff runs outside the response in `after()` through the per-owner in-flight guard and revalidates only when rows changed. |
| `/assignments` | 5 | Proxy auth → cached owner auth → required settings → parallel classes and assignments → dependent steps and null-spec IDs in parallel. |
| `/assignments/[id]/breakdown` | 6 | Proxy auth → cached owner auth → required settings → assignment → class and steps in parallel → dependent history checks in parallel. |
| `/assignments/import` | 3 | Proxy auth → cached owner auth → required settings. This route has no independent page queries to parallelize, so its critical database chain cannot be shorter. |
| `/classes` | 4 | Proxy auth → cached owner auth → required settings → classes, assignments, and sessions in parallel. |
| `/settings` | 3 | Proxy auth → cached owner auth → settings, Canvas status, and blocked days in parallel. The Google section streams behind Suspense; its connection/token/OAuth/calendar work no longer blocks the page, and its token exchange and calendar list are request-cached instead of repeated. |
| `/checkin` | 6 | Proxy auth → cached owner auth → required settings → assignments and classes in parallel → dependent steps and sessions in parallel → dependent blocks. |

## Log

### P0-T1 — Project skeleton

- Created a Git-tracked Next.js app with TypeScript strict mode, App Router, Tailwind CSS, ESLint, the `src/` layout, and the `@/*` import alias.
- Initialized shadcn/ui without retaining any generated components.
- Added Vitest with a passing scheduler test and configured typecheck, lint, and one-shot test scripts.
- Added the required project folders, environment-variable template, and minimal Runway placeholder homepage.
- Verified typecheck, lint, one test, production build, and the live homepage successfully; confirmed only `.env.example` is present and its exception overrides the `.env*` ignore rule.
- Confirmed `AGENTS.md` retained its original SHA-256 checksum: `392f51740eb2b96c225c83aa5eaad285ef162ff316e54c4cf3bf6c865518fbb5`.
- Decisions: used the tool and version choices recorded above.
- Known issues: dependency audit and external lockfile warning recorded above.

### P0-T2 — Temporary GitHub repository validation

- Created a temporary private GitHub repository and connected it as `origin` during setup; it was later deleted before public-release preparation.
- Pushed the local `main` branch and confirmed the repository visibility is private.
- Confirmed the remote contains `AGENTS.md`, `PROGRESS.md`, and the application code.
- Confirmed `.env.example` is the only environment-type file tracked on GitHub.
- Decisions: used the existing authenticated GitHub account and HTTPS Git protocol configured by GitHub CLI.
- Known issues: none introduced by this task.

### P0-T2-a — Public repository preparation

- Added the MIT license and a public project README.
- Added the `ALLOWED_EMAIL` variable name to the environment template.
- Switched all commit author and committer identities to the configured GitHub noreply identity.
- Completed the personal-data scan and removed disallowed references from project documentation.
- Rebuilt Git history as one clean commit because the earlier local commits contained a local machine path.
- Decisions: retained the authorized public owner identity and project context while removing disallowed data.
- Known issues: none introduced by this task.

### P0-T2-b — Public GitHub repository connected

- Published the repository at https://github.com/Muffi7869/runway with public visibility.
- Confirmed the repository is MIT licensed and contains the prepared public README.
- Verified the working tree contained no secrets or disallowed environment files before publishing.
- Decisions: secret scanning and push protection remain for Mufaddal to enable manually in GitHub settings.
- Known issues: secret scanning and push protection are not yet confirmed enabled.

### P0-T3 — Vercel deployment live

- Connected the GitHub repository to Vercel and confirmed the first deployment succeeded.
- Added the visible `v0.0.1` marker to test automatic deployments from the `main` branch.
- Decisions: recorded the live deployment URL above.
- Known issues: none introduced by this task.

### P0-T3-b — Phase 0 report

- Wrote the Phase 0 report with requirement status, changed files, verification output, known issues, setup status, testing instructions, commits, and the remaining review question.
- Decisions: normalized machine-specific paths and package banners in public verification output.
- Known issues: GitHub secret scanning and push protection still need manual confirmation.

### P0-FIX — Phase 0 cleanup

- Set `turbopack.root` and `outputFileTracingRoot` to one project-root value computed by the Next.js configuration.
- Confirmed the non-forced audit attempt left the result at 9 high findings and 0 critical findings, with no dependency changes retained.
- Pinned the project to Node.js 24 through package engine metadata and `.nvmrc`.
- Decisions: did not apply forced major downgrades or move shadcn between dependency groups.
- Known issues: the audit finding and pending Orchestrator decision are recorded above.

### P0-FIX-c — shadcn development dependency

- Moved shadcn from dependencies to devDependencies without changing its version or adding packages.
- Confirmed the only application use is a build-time stylesheet import; the shadcn configuration also references its schema, and there are no runtime imports.
- Confirmed npm audit reports 9 high findings overall and 0 high findings for runtime dependencies.
- Decisions: retained `agentRules: false` as confirmed by the Orchestrator.
- Known issues: the development-only audit findings remain because no non-breaking fix exists.

### P1-T1-a — Supabase clients and CLI

- Added `@supabase/supabase-js` 2.117.2 and `@supabase/ssr` 0.12.7 as application dependencies, plus Supabase CLI 2.120.0 as a development dependency.
- Initialized the local Supabase configuration non-interactively without IDE settings.
- Created browser and server clients in `src/lib/db` with clear environment-variable validation and cookie handling for Server Components.
- Decisions: no CLI install-script approval was needed, and no package scripts were approved.
- Manual step: Mufaddal will link the CLI to the Supabase project by hand; Codex did not log in, link, or push database changes.
- Known issues: none introduced by this task.

### P1-T2-a — Core schema migration

- Wrote one migration for all eight core tables, their named constraints, automatic `updated_at` triggers, and Row Level Security policies.
- Added exactly three authenticated policies per table for select, insert, and update; no delete or anonymous policies were added.
- Decisions: sessions use one row per step touched, with direct step and assignment references plus before/after percentages. This keeps per-class pace calculations simple to aggregate and preserves foreign-key enforcement for the step.
- Manual step: the migration has not been applied; Mufaddal will review and push it to Supabase by hand.
- Known issues: none introduced by this task.

### P1-T2-b — Generated database types

- Added the database types generated from the live Supabase schema, covering all eight core tables.
- Typed both the browser and server Supabase clients with the generated `Database` type.
- Decisions: kept the generated types file unchanged and made no runtime or schema changes.
- Known issues: none introduced by this task.

### P1-T3-a — Owner check and tests

- Added a pure owner-email comparison helper that trims and lower-cases both inputs.
- Added unit coverage for matches, mismatches, capitalization, whitespace, missing user email, and every missing allowed-email form.
- Decisions: the helper fails closed when either value is absent or blank and does not read environment variables or log values.
- Known issues: none introduced by this task.

### P1-T3-b — Google sign-in with owner lock

- Added Google sign-in, the OAuth callback, owner-only route protection, a private-app notice, and sign-out.
- Moved the existing homepage into a protected route group with a minimal header.
- Decisions: used `src/proxy.ts`, as required by the installed Next.js version. The public paths are `/login`, `/auth/callback`, and `/private`.
- Decisions: Google sign-in uses `prompt=select_account` so the owner can choose a different account while testing, without requesting extra scopes or offline access.
- Known issues: real Google sign-in requires browser testing by Mufaddal.

### P1-T4-a — Settings validation and tests

- Added shared Zod validation for settings inputs using integer minutes and days, including the requested relational rules and boundary checks.
- Added optional HTTPS-only Canvas feed validation with error messages that do not echo submitted values.
- Added hours-and-minutes conversion helpers and unit tests for all requested rules and boundaries.
- Decisions: kept the schema client-safe and shared, with no server-only code or additional validation limits.
- Known issues: none introduced by this task.

### P1-T4-b — App shell and settings gate

- Extended the protected header with navigation for Week, Assignments, Classes, and Settings while retaining sign-out.
- Added the four requested placeholder pages and changed the root route to redirect to Week.
- Added a shared server gate that authenticates the owner, reads only the required non-secret settings columns, and redirects incomplete settings to the Settings page.
- Decisions: every protected page calls the gate directly except Settings, which calls the owner check directly to avoid a redirect loop.
- Known issues: none introduced by this task.

### P1-T4-c — Settings page

- Added the owner-only Settings form with shared client and server validation, controlled inputs, and field-level errors.
- Added settings upsert behavior using the authenticated user ID and the fixed `America/Los_Angeles` timezone.
- Kept the Canvas feed URL secret by reading only a server-side saved-status count, returning only a boolean, and preserving an existing value when no replacement is submitted.
- Decisions: existing non-secret settings are prefilled; a new form starts empty except for the required 23:30 check-in default.
- Known issues: none introduced by this task.

### P1-T4-d — Classes page

- Added the owner-scoped Classes page with controlled forms for adding, renaming, and recoloring classes.
- Added one fixed eight-color palette and pure server-side validation for trimmed non-empty names and palette colors.
- Displayed each class pace ratio read-only to one decimal place and added unit coverage for class validation.
- Decisions: `classes.color` stores the stable palette key; pace ratios are never accepted from or written by the client actions.
- Known issues: none introduced by this task.

### P1-T4-c-fix1 — Settings time parsing

- Fixed the settings time parsing failure caused by representing unparseable time strings as `NaN`, which exposed technical Zod errors and prevented saving.
- Added one shared parser for form and database time strings plus one shared formatter for form and database boundaries.
- Added plain-English required-field messages and regression tests for valid, malformed, empty, and round-trip time values.
- Decisions: kept minutes since midnight as the form and validation representation and retained database time strings only at the database boundary.
- Known issues: none introduced by this task.

### P1-T4-e — Phase 1 report

- Wrote the Phase 1 report with implementation status, database decisions, changed files, fresh verification output, audit totals, manual checks, setup status, and testing instructions.
- Decisions: applied the established public-safety substitutions to machine-specific verification output without changing results or pass counts.
- Known issues: the development-only audit findings remain documented in the report.

### P1-FIX-a — Settings validation rules

- Confirmed the nine-table contract defines `session_steps` with its session and step links, allowed progress values, and progress ordering, while `sessions` no longer contains step progress fields.
- Added the 15-minute minimum block rule and the rule requiring the study window to fit at least one minimum block, with boundary and message tests.
- Rules audit: Zod already enforced maximum block versus minimum block and daily maximum versus maximum block; the two new rules were missing. The current migration has none of the four relationship constraints.
- Decisions: used the explicit `session_id` now present in the updated contract; no fallback to the brief was needed.
- Known issues: database enforcement for these four rules remains for the separate database-fix task.

### P1-FIX-b — Session steps and database settings rules

- Wrote a new, unapplied migration that removes per-step progress columns from `sessions` and creates `session_steps` with progress checks, uniqueness, timestamps, Row Level Security, and owner-scoped policies.
- Added the four settings relationship rules as named database constraints and included a rollback-only SQL Editor verification script.
- Decisions: used the existing shared timestamp trigger function and kept every foreign key non-cascading; the migration refuses to run if any session row exists.
- Manual step: Mufaddal will apply the migration and regenerate database types by hand; Codex did neither.
- Known issues: the migration and rollback-only verification script have not yet been run against the linked database.

### P1-FIX-c — Regenerated types and Phase 1 addendum

- Verified the regenerated database types contain all nine contract tables, give `session_steps` its session, step, and progress fields, and remove per-step fields from `sessions`.
- Confirmed application source does not read or write the removed session fields and appended the P1-FIX correction addendum to the Phase 1 report.
- Decisions: the sessions and `session_steps` design recorded above remains the authoritative design; earlier log entries are preserved as historical records.
- Known issues: none introduced by this task.

### P2-T1-a — Google scopes and token encryption helpers

- Confirmed the ten-table contract includes `google_connection`, the exact three allowed Calendar scope names, encrypted refresh-token storage, and a field for granted scopes.
- Verified the three scope URLs, descriptions, and sensitivity classifications against Google's official Calendar and OAuth documentation.
- Added the readonly Calendar scope list and missing-scope helper with unit coverage for absent, partial, duplicate, whitespace-padded, and extra scopes.
- Added AES-256-GCM token encryption helpers using a call-time environment key, randomized IVs, authenticated versioned payloads, generic decryption failures, and unit coverage for round trips, tampering, key failures, and secret-free errors.
- Added the token-encryption variable name to the environment template without a value.
- Decisions: used only Node's built-in cryptography and requested no scope beyond the three allowed by the contract.
- Known issues: none introduced by this task.

### P2-T1b-a — Public privacy page and landing page

- Confirmed hard rule 12 prohibits sending Google Calendar data to any AI service and preserved the updated instruction file unchanged.
- Added exactly matched public routes for `/` and `/privacy` while keeping every nested or similarly named route protected.
- Moved `/` out of the protected route group into the root page, where anonymous visitors see the landing page, the owner continues to Week, and signed-in non-owners remain denied.
- Added a static privacy page with no authentication code or data access and linked it from both the landing and sign-in pages.
- Added pure routing-decision tests covering public routes, protected routes, exact matching, owner and non-owner outcomes, and existing public-route behavior, plus required privacy-source checks.
- Decisions: `/privacy` bypasses owner lookup entirely; all other existing session refresh and cookie-copying behavior remains unchanged.
- Known issues: none introduced by this task.

### P2-T1-b — Google connection migration

- Wrote one new migration for `google_connection` with encrypted-token storage, granted scopes, chosen calendar identifiers, sync state, the two approved connection statuses, and one row per user.
- Reused the shared timestamp trigger, enabled Row Level Security, and added only owner-scoped select, insert, and update policies for authenticated users.
- Added a rollback-only SQL Editor verification script for ten-table Row Level Security, valid insertion, per-user uniqueness, and status enforcement.
- Decisions: used the prompt's fallback database types and defaults where the contract did not specify them; every foreign key remains non-cascading.
- Manual step: the migration has not been applied; Mufaddal will push it and regenerate database types by hand.
- Known issues: none introduced by this task.

### P2-T1-c — Google connect flow and token helper

- Added the owner-only Google Calendar connect and callback routes with a short-lived state cookie, code exchange, encrypted refresh-token storage, and explicit connection status handling.
- Added the server-only access-token helper, which returns refreshed access tokens without storing them and distinguishes reconnect, unreadable-token, and temporary Google failures.
- Protected against connecting the wrong account with both a sign-in hint and a primary-calendar account comparison; mismatched or unverifiable tokens are revoked and never saved.
- Stored the actual granted scopes on every successful account check, marking incomplete grants as `needs_reconnect` and reporting only missing scope names.
- Decisions: Google client credentials are set locally and in Vercel. The token-encryption key must have the same value in both environments because they use one database; losing it requires reconnecting Google.
- Known issues: the real Google OAuth flow requires browser testing by Mufaddal.

### P2-T1-d — Google connection status UI

- Added a separate Google Calendar section to Settings that displays not connected, connected, or reconnect-required status from an explicit status-only database query.
- Added plain anchor actions for connecting or reconnecting without route prefetching.
- Added fixed callback-result messages and filtered missing permissions against only the three approved scope names before display.
- Decisions: the Settings page remains reachable before settings are complete, and no encrypted token data is selected or sent to the browser.
- Known issues: none introduced by this task.

### P2-T2-a — Calendar API helpers and Runway calendar find-or-create

- Added small fetch-based helpers to list visible and hidden calendars with bounded pagination, create a calendar, identify owned non-primary Runway calendars, and return structured API errors without response bodies.
- Added a server-only coordinator that verifies the connected state, obtains a fresh access token, and deterministically returns, adopts, or creates the Runway calendar while reporting extras.
- Decisions: deliberately store no placeholder value. The coordinator lists before creating and saves with a compare-and-set update so a concurrent request cannot overwrite the winning calendar identifier.
- Known issues: extra Runway calendars are reported but never deleted.

### P2-T2-b — Calendar picker

- Added the connected-only Settings calendar picker, which ensures the Runway calendar exists, loads calendars server-side, and filters the selected Runway calendar plus every other Runway candidate before rendering.
- Added controlled checkbox state, primary-calendar labels, the extra-Runway-calendar notice, and graceful reconnect or temporary Google failure states.
- Added shared selection validation and a server action that re-fetches Google calendars, rebuilds the allowed identifier set, and updates only `fixed_calendar_ids` for the authenticated owner.
- Decisions: browser-submitted calendar identifiers are never trusted; empty, duplicate, excessive, stale, and Runway-calendar selections are rejected before any save.
- Known issues: none introduced by this task.

### P2-T3-a — Time helper and event mapper

- Added pure `Intl.DateTimeFormat`-based Los Angeles time helpers for zoned parts, local-to-UTC conversion, calendar-day arithmetic, Monday selection, and the six-week synchronization window.
- Added a pure Google event mapper that keeps only the fixed-event fields, converts explicitly offset timed events to UTC, and reports each excluded or unparseable event with a fixed skip reason.
- Added focused coverage across the November 2026 daylight-saving transition, recurring instances, non-Los-Angeles offsets, all skip rules, and the required out-of-office and focus-time retention.
- Decisions: working-location events are skipped, while out-of-office and focus-time events remain fixed commitments; no descriptions or attendee identities are represented by the mapper input type.
- Known issues: none introduced by this task.

### P2-T3-b — Events fetcher and sync planner

- Added a paginated Google events fetcher with encoded calendar identifiers, the fixed UTC query window, expanded occurrences, deleted-event exclusion, and a strict fields list that omits descriptions and attendee emails.
- Normalized responses into the mapper's minimal event type so unexpected response fields cannot be retained.
- Added a pure fixed-event diff planner for inserts, changed-field updates, removed-event deletes, and deselected-calendar deletes using calendar-and-event composite keys and instant-based time comparisons.
- Decisions: the planner assumes the upcoming database uniqueness constraint prevents duplicate keys and contains no duplicate-healing behavior.
- Known issues: none introduced by this task.

### P2-T3-c — Fixed-event delete policy and unique key

- Wrote one new migration that rejects pre-existing duplicate Google event keys before adding the fixed-event composite unique constraint.
- Added the only delete policy in the schema, scoped to the authenticated owner's fixed events; assignments, sessions, and every other table still have no delete policy.
- Decisions: the migration is written but has not been applied; Mufaddal will push it by hand.
- Known issues: none introduced by this task.

### P2-T3-d — Fixed-event sync engine

- Added the owner-only fixed-event sync service, manual sync action and controls, and stale-data automatic sync on the Week placeholder page.
- Fetches and maps every selected calendar before any fixed-event write, combines inserts and updates into full-row unique-key upserts, and performs deletions last in bounded batches.
- Added service coverage for successful diffs, repeat synchronization, reconnect and calendar failures, write failures, empty selections, unreadable-event counts, and busy-event filtering.
- Decisions: automatic synchronization runs only when connected calendars exist and the last successful sync is missing or more than 30 minutes old; the Week grid remains deferred to the next task.
- Known issues: none introduced by this task.

### P2-T4-a — Week-view layout logic

- Added pure Week-view helpers for Los Angeles week selection and bounds, seven-day generation, per-day event segmentation, overlap lanes, visible hour ranges, relative sync text, and time-range labels.
- Added boundary coverage for invalid week parameters, events crossing week and day edges, lane grouping, study-window expansion, and relative-time wording.
- Decisions: week bounds use Los Angeles midnights while segment positions use wall-clock minutes, so the fall-back week spans 169 real hours without shifting displayed event times.
- Known issues: none introduced by this task.

### P2-T4-b — Week view

- Replaced the Week placeholder with an owner-only weekly calendar that loads explicit fixed-event fields, uses the saved study window, and supports previous, current, and next-week navigation.
- Added a responsive seven-day grid with Los Angeles wall-clock positioning, overlap lanes, neutral read-only event blocks, today highlighting, and relative last-sync text.
- Added a one-day phone view with bounded arrow navigation and swipe gestures while keeping all seven day columns visible at larger breakpoints.
- Decisions: disconnected and reconnect-required states show a Settings banner instead of calendar data or sync controls; automatic sync retains the established 30-minute rule.
- Known issues: none introduced by this task.

### P2-T4-b-fix1 — Week event positioning

- Fixed event blocks appearing after the hour grid by giving each day one explicit relative-positioned coordinate box shared by its absolute grid lines and event layer.
- Added a pure pixel-placement helper with tests for row offsets, proportional duration height, minimum short-event height, pre-grid clamping, and the reported multi-hour positions.
- Decisions: the hour gutter and every responsive day column use the same total pixel height and top origin; event blocks render above grid lines with clipped overflow.
- Known issues: none introduced by this task.

### P2-T4-b-fix2 — Scoped Week grid layout

- Diagnosed that Tailwind is imported and all Week responsive utilities are present in the production CSS, but the reported runtime layout still depended on those global utilities being applied; replaced every layout-critical Week-grid utility with scoped CSS Module rules and explicit event geometry.
- Added static-markup tests proving that all seven day columns render, hour lines and event blocks share each day container, reported event times receive the expected top offsets, overlapping lanes differ horizontally, and an empty weekend remains empty.
- Decisions: retained the 768-pixel phone-to-desktop switch, swipe controls, Week logic, and placement math unchanged.
- Known issues: the site-wide sans font variable is self-referential, so the body falls back to the browser's serif font. The smallest fix is to point the global sans variable at the existing Geist sans variable; this task intentionally did not change global styling.

### P2-T4-c — Phase 2 report

- Wrote the Phase 2 report with implementation requirements, all ten Orchestrator decisions, database changes, fresh verification and audit results, manual checks, setup status, testing steps, and Phase 2 commits.
- Decisions: treated the six manual checks supplied as “YES/NO” as open rather than assuming completion; checks explicitly supplied as “YES” are recorded as done.
- Known issues: the unconfirmed manual checks, development-only audit findings, first-time calendar race behavior, and global font fallback are documented in the report.

### P2-T4-c-fix1 — Phase 2 report correction

- Corrected the Phase 2 report to match the supplied real manual results: every testable check is confirmed, while three special event types remain untestable with a personal Gmail account and are covered by unit tests.
- Decisions: removed the resolved manual-results question and retained the separate global-font maintenance question.
- Known issues: no manual check remains open; the report still documents the event-type testing limitation, development-only audit findings, first-time calendar race behavior, and global font fallback.

### P2-FIX — Global font variable

- Fixed the global sans-font mapping, which referenced itself and left the browser to use its serif default, by pointing it to the loaded Geist sans variable with a system sans fallback stack.
- Confirmed the root layout already applies the Geist sans and mono variable classes to the document root and the Week grid uses fixed pixel geometry and percentage lane widths rather than font-dependent sizing.
- Decisions: retained the existing Geist and Geist Mono fonts and changed no other theme or layout value.
- Known issues: none introduced by this task.

### P3-T1-a — Assignment validation and helpers

- Added pure assignment input validation, Los Angeles deadline parsing and display helpers, estimate formatting, and status-grouped list sorting.
- Added boundary coverage for field limits, future-deadline rules, daylight-saving gaps and overlaps, formatting, and list ordering.
- Decisions: ambiguous fall-back deadlines resolve to the earlier instant; an unchanged past deadline may be retained during edit and preserves its exact stored instant, while a changed past deadline is rejected.
- Known issues: none introduced by this task.

### P3-T1-M — Nullable assignment spec and estimate migration

- Added a new, unapplied migration that makes assignment spec text and AI total estimate nullable, converts blank specs to null, and prevents blank specs or negative estimates.
- Decisions: null represents no spec yet and not broken down yet; no defaults or placeholder values were added.
- Manual step: Mufaddal will apply the migration by hand; Codex did not apply it or regenerate database types.
- Known issues: the migration is not yet applied.

### P3-T1-b — Assignment form and actions

- Regenerated database types from the linked live schema and confirmed assignment spec text and AI total estimates are nullable and optional on insert.
- Added owner-scoped server actions to create and edit active assignments, mark active assignments done or dropped, and restore done or dropped assignments without deleting rows.
- Added protected add and edit pages with one controlled shared form, class ownership checks, the medium create default, stored-value edit prefilling, and preserved submitted values on validation failure.
- Decisions: blank spec text is stored as null, new assignments leave the AI estimate unset, and unchanged past deadlines retain their stored instant through the shared validator.
- Known issues: the add and edit flows still require browser confirmation by Mufaddal.

### P3-T1-c — Assignments list page

- Replaced the Assignments placeholder with an owner-scoped list of active, done, and dropped assignments using the tested sorting and formatting helpers without selecting assignment spec text.
- Added class palette swatches, edit links for active rows, collapsed native Done and Dropped sections, and one controlled status-button component for Done, Drop, and Restore actions.
- Decisions: used scoped responsive styles for layout-critical wrapping so assignment rows remain usable without horizontal page scrolling on phone widths.
- Known issues: the visual layout and status-button flows require browser confirmation by Mufaddal.

### P3-T2-a — PDF text extraction helper

- Added unpdf 1.8.1 and a server-side PDF text extraction helper with content-signature, 4 MB, 50-page, empty-text, password, parser-error, cleanup, and shared 100,000-character checks.
- Added tests using generated fictional PDFs for normal extraction, page boundaries, image-only content, invalid and truncated files, early size rejection, locked files, text cleanup, and over-limit extracted text.
- Decisions: document page count is checked before extraction, parser errors are replaced with fixed safe messages, and every successfully opened document is destroyed in a finally block.
- Audit: npm reports the unchanged 9 high development-only findings and 0 runtime vulnerabilities; unpdf added no high or critical runtime finding.
- Known issues: scanned image-only PDFs contain no extractable text and are intentionally rejected with the paste-text message.

### P3-T2-b — PDF upload on assignment form

- Added authenticated, server-side PDF text extraction to the shared assignment form without storing the uploaded file or writing to the database.
- Added matching browser and server size checks with a 4 MB PDF limit, keeping the extracted text in the controlled spec field for review before Save.
- Set the Server Action request limit to 4.5 MB because the deployment platform rejects requests above roughly that size before the application can validate them.
- Decisions: kept upload feedback separate from assignment validation, and kept PDF parser code out of the client bundle through shared client-safe limit constants.
- Known issues: browser confirmation of the upload interaction remains manual.

### P3-T3-a — AI step breakdown module

- Confirmed in official OpenAI documentation that the configured model supports the Responses API, Structured Outputs, and low reasoning effort.
- Added OpenAI SDK 7.30.1 and a server-only breakdown module that builds bounded assignment input, requests a strict step schema, validates all output with Zod, and retries once with fixed safe errors.
- Added unit coverage for Los Angeles deadline formatting, blank and truncated specs, every step boundary, retry behavior, environment setup, request configuration, and error secrecy; tests use only a mock client.
- Audit: npm reports the unchanged 9 high development-only findings and 0 runtime vulnerabilities after adding the SDK.
- Decisions: the model is read only from `OPENAI_MODEL`, the real client is created only inside the generation function, and the input type has no calendar-data field.
- Known issues: no UI or server action uses the module yet, as required for this task.

### P3-T3-b — Breakdown action and page

- Added an owner-scoped, read-only server action that loads one active assignment and its class with explicit columns before requesting a validated AI breakdown.
- Added a protected breakdown page with a pending state, plain errors, read-only draft steps, a formatted total, and notices that nothing is saved and when the spec was shortened for the AI call.
- Added an active-only Break down link to the assignments list without changing its existing column selection.
- Decisions: draft steps remain only in client action state; the action performs no inserts, updates, deletes, Google reads, or fixed-event reads.
- Known issues: the real AI flow requires browser confirmation with the API key and model configured.

### P3-T4-M — Steps delete policy and atomic save function

- Added one unapplied migration with the owner-scoped steps delete policy and a SECURITY INVOKER function that atomically validates and saves one active assignment's ordered steps.
- Added explicit ownership, JSON shape, count, name, estimate, identifier, original AI total, logged-work, and scheduled-block checks with the required application SQLSTATEs.
- Added a rollback-only SQL Editor test for the scheduled-step guard and a successful save that keeps both fictional steps.
- Decisions: the original AI total changes only when supplied, existing progress is preserved, and no order uniqueness constraint was added.
- Manual step: Mufaddal will apply the migration and may run the separate rollback-only test in the SQL Editor; Codex did neither.
- Known issues: blocked step deletion remains intentionally unavailable until replanning can clear its blocks.

### P3-T4-a — Step editor logic

- Added client-safe shared step limits, pure immutable editor operations, validation, save-payload conversion, progress detection, and AI-draft conversion.
- Added current-plan total aggregation and display helpers plus safe mappings for every step-save database error code.
- Reused the shared name and minute limits in the server-only AI breakdown module while preserving its AI-specific step-count rules and exports.
- Added unit coverage for editor boundaries, immutable list operations, totals, progress, payload shape, draft conversion, and secret-free save errors; the existing AI breakdown tests remain unchanged.
- Decisions: current totals are always calculated from step minutes, AI totals remain separate, and logged-work steps cannot be removed by the editor helper.
- Known issues: none introduced by this task.

### P3-T4-b — Step editor and save

- Regenerated linked database types and confirmed the atomic `save_assignment_steps` function exposes the assignment, JSON steps, and optional original AI-total arguments.
- Replaced the read-only breakdown result with a controlled, phone-safe step editor for adding, renaming, estimating, reordering, and safely removing steps while keeping progress read-only.
- Added an owner-first save action that validates the browser payload and writes only through the atomic database function, with safe messages for logged-work, scheduled-step, ownership, and validation failures.
- Added a server-side regeneration lock for saved progress or logged work, kept fresh AI totals separate from calculated current totals, and showed calculated totals for active, done, and dropped assignments without selecting spec text.
- Decisions: fresh AI totals are sent only with a newly generated draft; ordinary edits leave the stored original estimate unchanged, and saving steps does not schedule work.
- Known issues: the full editor, AI regeneration, and save flow require browser confirmation by Mufaddal.

### P3-T5-b — Canvas feed logic

- Added `ical.js` 2.2.1 and pure modules for Canvas feed URL validation, bounded server-side fetching, iCalendar parsing, class matching, deadline resolution, import-window checks, import planning, and skipped-item summaries.
- Added unit coverage for both allowed hosts, unsafe URL forms, redirects and failures, streamed 2 MB enforcement, assignment parsing and skip counts, course-code matching, daylight-saving boundaries, import-plan categories, and skipped-item wording.
- Audit: npm reports the unchanged 9 high development-only findings and 0 runtime vulnerabilities; `ical.js` has no runtime dependencies and introduced no high or critical runtime finding.
- Decisions: titles longer than 120 characters become their first 119 trimmed characters plus an ellipsis; every omitted feed item is counted as outside the window, unsupported time, unreadable, or not an assignment.
- Known issues: none introduced by this task.

### P3-T5-M — Encrypted Canvas URL column

- Added one unapplied migration that adds the nullable encrypted Canvas feed URL column without a default and drops the former plaintext column.
- Decisions: the application produces encrypted values with AES-256-GCM; the previous plaintext value is intentionally discarded, and the user re-enters the link after the application update.
- Manual step: Mufaddal will apply the migration by hand and then run the follow-up application prompt immediately because the live Settings page is incompatible until that deployment completes.
- Known issues: the migration is not yet applied, and generated database types intentionally remain unchanged until the follow-up task.

### P3-T5-c — Encrypted Canvas link in Settings

- Regenerated linked database types and confirmed Settings exposes only the nullable encrypted Canvas feed URL column.
- Moved Canvas link management out of the main Settings schema and save action into owner-scoped Save, Replace, and Remove actions that validate the feed host and path and encrypt values with AES-256-GCM before storage.
- Added a server-only decrypting reader, a boolean-only saved state for the Settings client, and unit coverage proving valid fictional links are encrypted while disallowed links are neither encrypted nor echoed.
- Decisions: Settings never sends the saved link or ciphertext to the browser; removing the link stores null, and ordinary Settings saves never read, write, or clear the encrypted column.
- Known issues: the Save, Replace, and Remove interactions require browser confirmation by Mufaddal.

### P3-T5-d — Canvas import page

- Added a manual, stateless Canvas preview flow with New, Due date changed, and Already imported sections; imports and per-row due-date updates re-fetch and re-plan server-side using only submitted UIDs and editable choices.
- Added partial import summaries, owner-scoped class verification, fresh window checks, medium-weight assignments with null specs, date-only time editing, and individual confirmation for every changed due date.
- Added the required always-visible skipped-items line so omitted feed entries are counted by date window, unsupported time, unreadable data, or non-assignment UID.
- Added an ID-only null-spec query and an active-only Needs spec tag to the Assignments list, plus pure tests for preview shaping, row availability, and status-safe tag decisions.
- Decisions: Canvas fetching remains manual-only; client titles and dates are never trusted, and done or dropped Canvas assignments remain read-only under Already imported.
- Known issues: the real preview, import, and due-date update flows require browser confirmation by Mufaddal with the saved Canvas link.

### P3-T5-e — Phase 3 report

- Wrote the Phase 3 report with an evidence-linked requirement check covering assignments, PDF extraction, AI breakdown, step editing, and Canvas import.
- Recorded fresh typecheck, lint, test, build, full-audit, runtime-audit, Phase 3 commit-log, and working-tree status output.
- Recorded the live PDF, AI, and Canvas pre-check results reported by Mufaddal and left the live Canvas import and encrypted-link checks explicitly unconfirmed.
- Decisions: kept the exact eleven-section report format by placing New dependencies under Files changed and Live checks under Tests.
- Known issues: the development-only audit findings, pending Canvas live checks, and Phase 4 dependency of the real scheduled-step guard check are documented in the report.

### P4-1 — Scheduler engine and Phase 4 migration

- Added a pure, deterministic scheduler that plans active-assignment steps into Los Angeles study windows around fixed events, protected blocks, blocked days, daily limits, working deadlines, buffers, horizons, pace ratios, and progress.
- Added exhaustive unit coverage for capacity, ordering, warnings, spreading, blocks and padding, step progress, pace, minimum and maximum block behavior, overdue and horizon handling, both daylight-saving transitions, overlaps, and shuffled-input determinism.
- Added one unapplied migration with planning metadata, the owner-scoped blocks delete policy, atomic future-planned-block replacement, and the updated step-save behavior that removes future planned blocks while protecting history.
- Updated and added rollback-only SQL checks for checked-in-step rejection, future-planned-step removal, block diffing, history preservation, and non-active assignment rejection; these checks were reviewed but not run, as required.
- Decisions: block ownership uses the table's direct user identifier; the existing Google connection status constraint already permits reconnect-required state, so it was unchanged.
- Known issues: the migration requires Mufaddal's manual database push; the rollback-only checks were deliberately not run against a database in this task.

### P4-2 — Replan service, Week blocks, and triggers

- Regenerated the linked database types and connected the pure scheduler to an owner-scoped, server-only replan service with stale fixed-event refresh, atomic planned-block replacement, stored warnings, and per-owner in-flight serialization.
- Added the Week Replan control, relative planning time, active-assignment warning banner, and class-colored planned blocks sharing the existing overlap layout with gray fixed events.
- Triggered best-effort replanning after successful step saves, assignment create/edit/status changes, Canvas imports, and Canvas due-date updates without allowing planning failures to undo the primary action.
- Locked AI regeneration when any saved step has a block, and updated the protected-step removal message while allowing the database function to remove steps that have only future planned work.
- Decisions: stale sync failures fall back to stored fixed events; planned-block writes occur only through `replace_planned_blocks`; warning text is built only for assignments that remain active.
- Known issues: the browser behavior listed under Manual checks remains for Mufaddal to confirm in fast mode.

### P4-3 — Google Calendar block mirror and Phase 4 report

- Added a server-only, idempotent mirror that reconciles future planned blocks with private block-tagged events on the verified Runway calendar, including create, update, orphan removal, duplicate collapse, database event-id repair, bounded concurrency, and one retry for rate limits or server failures.
- Integrated mirroring at the successful end of every replan, so the Replan button and every existing assignment, step, and Canvas trigger share the same path without allowing Google failures to undo the database plan.
- Added reconnect handling for authorization failures and a quiet Replan result message for other Google failures that will be retried on the next replan.
- Added mocked Google and in-memory database tests for event formatting, Runway-calendar targeting, three-run idempotence, moved and removed blocks, orphan and untagged events, duplicates, partial failure recovery, authorization handling, server failures, paging, and gone-event deletion.
- Wrote the Phase 4 report with the full scheduler, replan, database, Week view, trigger, carryover, and Google mirror requirement check plus fresh verification and audit output.
- Decisions: event reconciliation lists future events from the Runway calendar and inspects the private `runway_block_id`; untagged events are never changed, and no new dependency or migration was needed.
- Known issues: the live Google Calendar and phone behavior listed under Manual checks remains for Mufaddal to confirm.

### P6-1 — Phase 6 schema, advisory lock, and pace engine

- Added one unapplied Phase 6 migration that serializes per-owner replans across instances, permits an explicit owner only for service-role replans, adds the missing session and blocked-day uniqueness rules, enables owner-scoped blocked-day deletion, and provides an atomic owner-only check-in function.
- Added pure pace calculation and description helpers with coverage for fast, slow, clamped, zero-progress, multi-step, combined-session, rounded, and invalid numeric inputs.
- Added rollback-only SQL checks for the advisory lock, owner identity paths, same-day session replacement, earliest progress preservation, block check-in, progress regression, assignment ownership, and active status.
- Decisions: check-in dates always use the current Los Angeles date; same-day minutes replace rather than accumulate; unchanged step progress creates no session-step row; the existing session-step uniqueness constraint was retained.
- Known issues: the migration is not applied to the remote database; the rollback-only SQL tests could not run because Docker and Podman are unavailable and remain for P6-4; the live check-in and pace behaviors remain under Manual checks.

### P6-2 — Check-in page, pace updates, and live pace

- Regenerated linked database types and confirmed the atomic check-in function plus the owner-aware planned-block replacement signature are live.
- Added a responsive owner-only Check in page that groups yesterday and today's planned, missed, and checked-in work, supports same-day updates and unscheduled work, preserves entered values, and prevents choosing progress below the saved percentage.
- Added a validated server action that filters unchanged or lower progress before the atomic check-in RPC, recomputes touched class pace from all class history, replans without risking the saved check-in, and detects fully completed active assignments.
- Added reusable completion prompts backed by the existing Mark done action, a Check in navigation item, and descriptive live pace text on the Classes page.
- Added pure unit coverage for check-in grouping and defaults, progress choices, minute clamping, safe error mapping, and pace-input assembly across active, done, dropped, and zero-progress sessions.
- Decisions: same-day unscheduled work reuses existing session minutes; database errors are mapped to fixed plain messages; pace and replan failures are quiet follow-up states because the atomic check-in has already succeeded.
- Known issues: the browser behavior listed under Manual checks remains for Mufaddal to confirm in fast mode.

### P6-3 — Cron jobs, reminder email, and injected-client replan

- Added fail-closed, constant-time cron authorization, a server-only service-role database client, paginated single-owner resolution, and strict import-boundary coverage.
- Added daily reminder and morning cron routes. The reminder counts only the owner's planned and checked-in blocks for the current Los Angeles day and sends only that count plus a check-in link; the morning route marks earlier planned blocks missed, replans, and mirrors Google Calendar without letting one later-stage failure stop the next stage.
- Confirmed from Vercel's current Cron Jobs Usage & Pricing and Managing Cron Jobs documentation that Hobby supports 100 jobs per project, a minimum interval of once daily, and hourly scheduling precision of up to 59 minutes.
- Decisions: scheduled the reminder at `0 6 * * *` and morning processing at `0 15 * * *` because the plan has hourly precision; these remain on the intended side of Los Angeles midnight in both daylight and standard time.
- Decisions: the default Resend onboarding sender can deliver only to the email belonging to the Resend account, so that account email must equal the configured allowed owner email unless a verified sender is configured.
- Known issues: the live delivery timing and Vercel dashboard registration remain in Manual checks.

### P6-4 — Rough day, days off, and Phase 6 report

- Added the one-tap Week rough-day control with owner-scoped save and Undo actions, automatic replanning, a pure moved-minutes summary, and newly introduced or worsened shortfall messages.
- Added the Settings Days off section with upcoming dates, validated travel, sick, and other reasons, owner-scoped add and remove actions, and automatic replanning after each change.
- Added pure tests for Los Angeles date handling, moved planned minutes, warning comparisons, valid calendar dates, allowed reasons, and past-date rejection.
- Confirmed the applied Phase 6 migration defines the blocked-day uniqueness rule and owner delete policy and regenerated linked database types without a resulting type-file change.
- Attempted the full local rollback SQL suite, but the Supabase local stack could not start because neither Docker nor Podman is installed; no database reset or SQL test ran.
- Wrote the evidence-based Phase 6 report with fresh application checks, audits, commit history, schema evidence, and the current manual-check list.
- Decisions: a saved rough day remains saved when replanning fails and shows a quiet retry note; Days off lists only today and future rows in Los Angeles; all database mutations remain owner-scoped.
- Known issues: the local SQL rollback suite remains unexecuted until Docker or Podman is available, and the live interactions listed under Manual checks remain for Mufaddal.

### P6-FIX — Rollback SQL test runner

- Audited every standalone SQL test, added explicit transaction and auth-context coverage where missing, removed email-like fixture values, and updated the legacy schema check to the current ten-table contract.
- Added one SQL Editor runner that exercises assignment-step saves, planned-block replacement, atomic check-ins, owner delete policies, RLS isolation, and uniqueness constraints with fixed fictional rows.
- Each runner test deliberately rolls back its inner subtransaction before recording its result; the final RN002 report aborts the outer transaction so no test data or temp table can persist.
- Added a dependency-free static checker for forbidden transaction endings, SQL Editor compatibility, balanced DO blocks, auth-role syntax, and public-repo secret patterns.
- Decisions: grouped closely related assertions into four named runner tests, followed by per-table unchanged-count checks; results appear in the final RUNNER REPORT error text with failures first.
- Known issues: PostgreSQL and Docker are unavailable, so the SQL has not been executed; Mufaddal must run the combined file in the Supabase SQL Editor and confirm zero failures.

### P6.5-UI-1 — Design system foundation and app shell

- Added the approved light and dark design tokens, eight-class palette, shadcn and Tailwind mappings, Geist typography, focus treatment, reduced-motion behavior, and token-based styling for existing layout-critical CSS.
- Added a pre-paint System, Light, and Dark theme system backed by local storage and a one-year cookie, plus the accessible segmented theme control and pure theme tests.
- Added shared buttons, cards, class chips, tags, segmented controls, tabs, progress bars, banners, steppers, labeled form fields, and navigation items with server-rendered component coverage.
- Replaced the protected header with the responsive 232-pixel sidebar, active navigation, a read-only owner-filtered Check in badge, Google sync status, owner block, and the existing sign-out action.
- Decisions: optional sidebar data failures render a usable shell without a badge or sync line; theme state remains device-local and introduces no database or server-action change.
- Known issues: signed-in screens and theme persistence still require the manual visual checks listed above because Codex cannot sign into the owner-only app.

### P6.5-UI-2 — Week, Check in, and signed-out pages

- Restyled Week with the approved 48-pixel calendar rows, today treatment, minute-updating current-time line, class-tinted planned blocks, faded historical blocks, warning banner, and responsive Today panel.
- Added pure weighted assignment-progress and Los Angeles wall-clock current-time-position helpers with boundary and DST coverage, plus presentational tests for the Week panel and grid.
- Restyled Check in into assignment cards with the existing progress and minutes controls unchanged, plus summary, success, and per-class pace cards; preserved the existing action payload fields and behaviors.
- Restyled the signed-out landing, login, privacy, and private pages with a shared no-sidebar shell and an aria-hidden product preview containing only invented content.
- Decisions: added only small owner-filtered, explicit-column reads needed to present existing Week and Check in data; retained all scheduling, pace, authentication, and action behavior.
- Known issues: Codex cannot sign into the owner-only app, so the signed-in visual and save checks remain in Manual checks.

### P6.5-UI-3 — Assignments, plan editor, Import, Classes, Settings, and Phase 6.5 report

- Restyled Assignments with counted status tabs, Los Angeles week groups, class chips, progress, current and original AI totals, active-only tags, and the existing action controls.
- Restyled the plan editor and Canvas import while preserving every server-action field, hidden JSON payload, disabled state, and data behavior.
- Restyled Classes with owner-filtered summary statistics and an accessible eight-color popover that closes on Escape or outside interaction and returns focus.
- Restyled Settings into section cards and added the existing System, Light, and Dark ThemeControl under Appearance without changing Settings, Canvas, calendar, or Days off actions.
- Added pure and markup tests for assignment grouping across daylight-saving boundaries, class stats, assignment rows and tab counts, the color popover, and Appearance.
- Decisions: added only explicit-column, owner-filtered reads for assignment progress and class summary statistics; did not select assignment specs or render the saved Canvas link.
- Known issues: Codex cannot sign into the owner-only app, so signed-in visual comparison, theme persistence, and regression workflows remain in Manual checks.

### P6.6-1 — Speed and theme persistence

- Audited the protected routes and shared layout, recorded before-and-after critical-path round-trip stages, request-cached the owner, settings gate, and server Supabase client, and parallelized independent Settings and breakdown reads.
- Configured the closest Vercel function region, added token-based reduced-motion loading skeletons to every requested protected route, and kept internal page navigation on default-prefetching Next links; the Google OAuth endpoint remains a GET form action so it cannot be prefetched accidentally.
- Moved stale Week synchronization into `after()` with a shared per-owner in-flight guard, swallowed automatic failures, and revalidated Week only when fixed-event rows changed; explicit Sync and Replan behavior remains unchanged.
- Made explicit Light and Dark cookies part of the first root-layout HTML, retained pre-paint System resolution, made the cookie authoritative over stale local storage, and kept theme persistence independent of Supabase sign-out.
- Decisions: reading the theme cookie makes all routes dynamic without adding a network call; the Settings Google section now streams separately so Google cannot delay the main Settings response.
- Known issues: real authenticated timings and cross-tab theme persistence require the live manual checks listed above.

### P6.6-2 — Typography, layout, and focused screen fixes

- Replaced the previous sans and code fonts with Plus Jakarta Sans at the approved weights, retained tabular figures without a separate number font, and applied the larger shared type and spacing tokens across public and protected screens.
- Left-aligned protected content up to the approved width while retaining narrower left-aligned Settings and Check in layouts and phone stacking.
- Split overdue active assignments into the first non-empty group, reduced active rows to one visible plan action plus an accessible keyboard menu, and limited weight tags to high priority.
- Combined each Settings duration into one sentence-case label with side-by-side hour and minute controls while preserving every submitted field name and the existing validation schema.
- Limited Week shortfall banners to three unchanged warning lines plus a remaining-count line and added pure and markup coverage for the revised presentation.
- Decisions: the assignment menu uses plain React with Escape, outside-pointer, focus-return, and arrow-key handling; duration conversion rejects malformed or negative inputs without adding a new validation rule.
- Known issues: signed-in visual comparison and live Settings saves remain in Manual checks because Codex cannot access the owner account.

### P6.6-3 — Week declutter, site URL, and Phase 6.6 report

- Decluttered Week with a 56-pixel hour scale, study-window-based visible range, display-only adjacent block merging, height-aware labels, compact checked-in and missed markers, quiet cleaned fixed-event titles, two-lane overlap limits, accessible item details, Los Angeles past-day fading, a combined update/sync line, and the existing Sync action inside the shared more menu.
- Added pure coverage for hour visibility including daylight-saving time, block merging and labels, title cleaning, lane limits, past days, planned totals, plus sync regression cases for recurring, cross-calendar, moved, and cancelled Google events.
- Investigated the reported duplicate without changing sync behavior: the composite database key, mapper, planner, service, and Week placement do not duplicate one stored row; two selected calendars or two distinct Google event IDs can legitimately render side by side, so no event is hidden automatically.
- Added canonical URL helpers and wired metadata, Supabase and Google OAuth redirects, and reminder links to `NEXT_PUBLIC_SITE_URL`, retaining request-origin and local-development behavior plus the existing `APP_URL` email fallback.
- Documented the custom-domain and Resend sender cutover; no Vercel redirect was added and cron configuration was unchanged.
- Decisions: production domain text is present only in the environment template and public project documentation; external Google, Resend, GitHub, Canvas, and API endpoint URLs remain explicit because they are third-party destinations, not Runway canonical links.
- Known issues: the signed-in Week presentation, reported duplicate's real database rows, custom-domain account settings, Google verification, redirect cutover, and new-domain email delivery require the unchecked manual checks above.

### P6.6-FIX1 — Portaled popup menus and popovers

- Audited every popup pattern and moved the shared Assignments and Week action menu, Week calendar-item details, Classes color picker, and Week control result panels into one fixed-position portal attached to the document body.
- Added viewport-aware below-or-above placement with edge clamping and live repositioning on window resize and captured scrolling, while retaining rounded card clipping.
- Preserved assignment status form actions and fields, menu and popover accessibility, pending and error states, and existing visual tokens; added focused positioning, portal-contract, action-wiring, and keyboard-behavior coverage.
- Decisions: one shared popup layer token keeps every floating surface above cards and the sidebar; no application logic, action contract, data query, or persistence behavior changed.
- Known issues: signed-in visual confirmation remains in Manual checks because Codex cannot access the owner account.

### V2-1 Part 1 — Capacity, weekend window, and exam schema

- Added one unapplied migration for weekend study windows, Light/Normal/Heavy capacity settings, per-day capacity overrides, durable exam decisions, and the V2 Google calendar-selection columns.
- Preserved existing calendar behavior by mapping legacy selected calendars to Busy through `fixed_calendar_ids`; the new Show and Exams arrays start empty, and the Runway Events calendar identifier remains unused until V2-2.
- Retired the legacy daily-maximum constraints while retaining its nullable column for the currently deployed pre-V2 application; a later migration will drop it after the V2 application is live.
- Extended the rollback-only SQL runner with owner, stranger, anonymous, uniqueness, constraint, default, and calendar-array coverage for the V2 schema.
- Decisions: `Show` uses only the visible array, `Busy` uses only the existing fixed array, `Exams` uses both the fixed and exam arrays, and `Hidden` uses none. Custom capacity is the only level with `custom_minutes`; Off has no custom value and resolves to zero in pure planning logic.
- Known issues: Codex performed static SQL checks only. Mufaddal must apply the migration and run the rollback-only SQL runner before Part 2.

### SITE-1 — Public landing page

- Replaced the signed-out screen at `/` with a public landing page: an animated week that plays one scene per scroll, a pace example, a plain statement of where data goes, and links to the code, the privacy policy and sign-in. `/login` keeps the existing sign-in screen.
- `/` is now the same for everyone and skips the owner check, so it makes no Supabase call. Every other route keeps its check. A signed-in owner who opens `/login`, and a successful sign-in, now go straight to `/week` instead of through `/`.
- The animation is plain TypeScript that only changes transforms and opacity, stops when idle, turns itself off for reduced motion, and answers to wheel, touch and arrow keys. No dependency was added.
- Added tests for the scene timeline, the landing markup and the changed route rules.
- Decisions: the page is always dark and uses its own font and tokens, scoped to its CSS module; all demo content is invented.
- Known issues: checked locally with type checks on the pure modules, the new and changed tests, and the rendered page in Chrome at laptop and phone sizes. Packages could not be installed in that environment, so the full type check and production build ran on Vercel, and `npm run lint` and the complete test suite still need one run.
