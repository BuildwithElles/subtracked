# Subtracker MVP — Granular Development Plan (GitHub Project Board Ready)

This file contains the full, step-by-step MVP plan grouped by phases. Each task is scoped to **15–30 minutes**, has **one concrete deliverable**, clear **acceptance criteria**, **dependencies**, and **rollback** steps.

---

## Phase 1: Setup

### Task 1: Create `.env.local` from template
- **Objective:** Add required env vars for Supabase/Next.js.
- **Files to modify/create:** `.env.local` (copy from `.env.example` and fill placeholders).
- **Acceptance Criteria:** App boots with `npm run dev` without missing env errors; all keys present and non-empty.
- **Dependencies:** None
- **Rollback:** Delete `.env.local` and restore from `.env.example`.
- **Estimated time:** 15–20 minutes

### Task 2: Commit base Next.js config
- **Objective:** Create `next.config.js` with redirect `/` → `/dashboard`.
- **Files to modify/create:** `next.config.js`
- **Acceptance Criteria:** Visiting `/` redirects to `/dashboard` in dev.
- **Dependencies:** Task 1
- **Rollback:** `git checkout -- next.config.js`
- **Estimated time:** 15 minutes

### Task 3: Tailwind setup
- **Objective:** Add Tailwind config and enable app file scanning.
- **Files to modify/create:** `tailwind.config.js`, `app/globals.css`
- **Acceptance Criteria:** Tailwind classes render in the app; no build warnings about content globs.
- **Dependencies:** Task 2
- **Rollback:** Revert modified files
- **Estimated time:** 20 minutes

### Task 4: Scaffold App Router shell
- **Objective:** Create base app files: layout, loading, error, not-found.
- **Files to modify/create:** `app/layout.tsx`, `app/loading.tsx`, `app/error.tsx`, `app/not-found.tsx`
- **Acceptance Criteria:** Layout renders; loading and error pages show when simulated.
- **Dependencies:** Task 3
- **Rollback:** Revert these files
- **Estimated time:** 25–30 minutes

### Task 5: Add Playwright baseline
- **Objective:** Add `playwright.config.ts` and npm script `test`.
- **Files to modify/create:** `playwright.config.ts`, `package.json` (scripts)
- **Acceptance Criteria:** `npm run test` starts Playwright test runner.
- **Dependencies:** Task 2
- **Rollback:** Revert file and `package.json` changes
- **Estimated time:** 20 minutes

### Task 6: Create dashboard route placeholder
- **Objective:** Add minimal page at `/dashboard`.
- **Files to modify/create:** `app/(dashboard)/dashboard/page.tsx`
- **Acceptance Criteria:** Navigating to `/dashboard` renders placeholder content.
- **Dependencies:** Task 4
- **Rollback:** Remove the file
- **Estimated time:** 15 minutes

### Task 7: Set up Husky pre-commit (optional guard)
- **Objective:** Enable `prepare` script and lightweight pre-commit hook (lint/type-check).
- **Files to modify/create:** `package.json`, `.husky/pre-commit`
- **Acceptance Criteria:** Committing runs lint/type-check and blocks on failure.
- **Dependencies:** Task 5
- **Rollback:** Remove `.husky` folder and revert `package.json`
- **Estimated time:** 20 minutes

### Task 8: Verify auth & dashboard route groups
- **Objective:** Create empty route groups and placeholders.
- **Files to modify/create:** `app/(auth)/layout.tsx`, `app/(auth)/login/page.tsx` (placeholder), `app/(dashboard)/layout.tsx`
- **Acceptance Criteria:** Visiting `/login` shows placeholder; both route groups exist and compile.
- **Dependencies:** Task 4
- **Rollback:** Revert added files
- **Estimated time:** 20 minutes

---

## Phase 2: Database

### Task 9: Supabase CLI link & local config
- **Objective:** Connect repo to Supabase project.
- **Files to modify/create:** `supabase/config.toml` (validate/adjust), local project link state
- **Acceptance Criteria:** `supabase status` shows connected project; no auth/config errors.
- **Dependencies:** Task 1
- **Rollback:** `supabase unlink` or remove local project config
- **Estimated time:** 20 minutes

### Task 10: Apply initial schema migration
- **Objective:** Run `supabase db reset` to apply initial schema.
- **Files to modify/create:** `supabase/migrations/20240101000000_initial_schema.sql`
- **Acceptance Criteria:** Core tables exist (`users`, `categories`, `subscriptions`, `budgets`).
- **Dependencies:** Task 9
- **Rollback:** `supabase db reset` to reapply cleanly
- **Estimated time:** 20 minutes

### Task 11: Apply subscriptions migration
- **Objective:** Ensure `subscriptions` table migration runs.
- **Files to modify/create:** `supabase/migrations/20240101000001_create_subscriptions.sql`
- **Acceptance Criteria:** Table has `name`, `cost`, `billing_cycle`, `next_billing_date`, trial flags.
- **Dependencies:** Task 10
- **Rollback:** `supabase db reset`
- **Estimated time:** 15 minutes

### Task 12: Apply budgets migration
- **Objective:** Ensure `budgets` table is created.
- **Files to modify/create:** `supabase/migrations/20240101000002_create_budgets.sql`
- **Acceptance Criteria:** Budgets table present with FK to users; basic CRUD works via SQL.
- **Dependencies:** Task 10
- **Rollback:** `supabase db reset`
- **Estimated time:** 15 minutes

### Task 13: Apply RLS policies
- **Objective:** Enable RLS and add policies for users/categories/subscriptions/budgets.
- **Files to modify/create:** `supabase/migrations/20240101000003_setup_rls.sql`
- **Acceptance Criteria:** RLS enabled; per-user isolation verified with two different auth sessions.
- **Dependencies:** Tasks 10–12
- **Rollback:** Re-run reset; comment or drop policies as needed
- **Estimated time:** 25 minutes

### Task 14: Create default categories function
- **Objective:** Add `create_default_categories(user_uuid)` function.
- **Files to modify/create:** New SQL migration/snippet
- **Acceptance Criteria:** Calling function inserts defaults for a test user; re-runs are idempotent.
- **Dependencies:** Task 10
- **Rollback:** `DROP FUNCTION create_default_categories(UUID);`
- **Estimated time:** 15–20 minutes

### Task 15: Generate typed client types
- **Objective:** Create `lib/supabase/types.ts` via `npm run db:types`.
- **Files to modify/create:** `lib/supabase/types.ts`
- **Acceptance Criteria:** Types compile; TypeScript references succeed in the app.
- **Dependencies:** Tasks 10–14
- **Rollback:** Remove the generated file
- **Estimated time:** 15 minutes

---

## Phase 3: Authentication

### Task 16: Add Supabase browser client
- **Objective:** Implement `createBrowserClient` wrapper.
- **Files to modify/create:** `lib/supabase/client.ts`
- **Acceptance Criteria:** Browser client compiles and can call Supabase in dev (e.g., `auth.getSession()` works).
- **Dependencies:** Task 15
- **Rollback:** Revert file
- **Estimated time:** 15 minutes

### Task 17: Add Supabase server client
- **Objective:** Implement server client with cookie passthrough for server components and routes.
- **Files to modify/create:** `lib/supabase/server.ts`
- **Acceptance Criteria:** Server client can read cookies and return the current session in a server action.
- **Dependencies:** Task 15
- **Rollback:** Revert file
- **Estimated time:** 15–20 minutes

### Task 18: Implement auth middleware (protected routes)
- **Objective:** Configure `middleware.ts` to protect `/dashboard`, `/subscriptions`, `/budget`, `/settings` and handle `/login` redirect.
- **Files to modify/create:** `middleware.ts`
- **Acceptance Criteria:** Unauthed visit to `/dashboard` redirects to `/login`; authed visit to `/login` redirects to `/dashboard`.
- **Dependencies:** Tasks 16–17
- **Rollback:** Revert file
- **Estimated time:** 20–25 minutes

### Task 19: Build login page (email/password UI)
- **Objective:** Create `app/(auth)/login/page.tsx` with sign-in form using Supabase.
- **Files to modify/create:** `app/(auth)/login/page.tsx`
- **Acceptance Criteria:** Valid credentials create session and redirect to `/dashboard`; invalid shows inline error.
- **Dependencies:** Tasks 16–18
- **Rollback:** Remove the page file
- **Estimated time:** 25–30 minutes

### Task 20: Build register page (sign-up UI)
- **Objective:** Create `app/(auth)/register/page.tsx` with Supabase sign-up call.
- **Files to modify/create:** `app/(auth)/register/page.tsx`
- **Acceptance Criteria:** Creating a user works; user is redirected to `/login` or `/dashboard` (whichever you choose) after success.
- **Dependencies:** Task 16
- **Rollback:** Remove the page file
- **Estimated time:** 20–25 minutes

### Task 21: E2E: auth smoke test
- **Objective:** Add `tests/e2e/auth.spec.ts` for login flow & redirects.
- **Files to modify/create:** `tests/e2e/auth.spec.ts`
- **Acceptance Criteria:** `npm run test` passes: unauthenticated redirect to `/login`, successful login to `/dashboard`.
- **Dependencies:** Tasks 5, 18–20
- **Rollback:** Remove spec file
- **Estimated time:** 20–25 minutes

---

## Phase 4: Core Features

### Task 22: Dashboard metrics placeholder
- **Objective:** Create metric cards and budget progress components; render on `/dashboard`.
- **Files to modify/create:** `components/dashboard/metric-card.tsx`, `components/dashboard/budget-progress.tsx`
- **Acceptance Criteria:** Components render on `/dashboard` without data errors; placeholders visible.
- **Dependencies:** Task 6
- **Rollback:** Remove the component files
- **Estimated time:** 20–25 minutes

### Task 23: Subscriptions list page
- **Objective:** Implement `/subscriptions` list page.
- **Files to modify/create:** `app/(dashboard)/subscriptions/page.tsx`
- **Acceptance Criteria:** Page renders with empty state (no data) and loads without runtime errors.
- **Dependencies:** Task 6
- **Rollback:** Remove the page file
- **Estimated time:** 20 minutes

### Task 24: Subscription form component (create/edit)
- **Objective:** Build shared form for subscription CRUD.
- **Files to modify/create:** `components/subscriptions/subscription-form.tsx`
- **Acceptance Criteria:** Client-side validation for `name`, `cost`, `billing_cycle`, `next_billing_date`; form usable in create/edit pages.
- **Dependencies:** Task 23
- **Rollback:** Remove the component file
- **Estimated time:** 25–30 minutes

### Task 25: New subscription page
- **Objective:** Add `/subscriptions/new` using the form.
- **Files to modify/create:** `app/(dashboard)/subscriptions/new/page.tsx`
- **Acceptance Criteria:** Submitting valid data posts to API and redirects to `/subscriptions` with success state.
- **Dependencies:** Task 24
- **Rollback:** Remove the page file
- **Estimated time:** 20–25 minutes

### Task 26: Subscriptions API (collection)
- **Objective:** Implement `GET/POST` at `app/api/subscriptions/route.ts`.
- **Files to modify/create:** `app/api/subscriptions/route.ts`
- **Acceptance Criteria:** 
  - `GET /api/subscriptions` returns current user’s items (RLS enforced).
  - `POST /api/subscriptions` inserts valid row and returns JSON.
- **Dependencies:** Tasks 10–15, 16–17
- **Rollback:** Revert file
- **Estimated time:** 25–30 minutes

### Task 27: Subscriptions API (single resource)
- **Objective:** Implement `GET/PUT/DELETE` at `app/api/subscriptions/[id]/route.ts`.
- **Files to modify/create:** `app/api/subscriptions/[id]/route.ts`
- **Acceptance Criteria:** CRUD on a single resource; `404` on missing/unauthorized; returns JSON.
- **Dependencies:** Task 26
- **Rollback:** Revert file
- **Estimated time:** 25–30 minutes

### Task 28: Budget API
- **Objective:** Implement collection route for budget read/write.
- **Files to modify/create:** `app/api/budget/route.ts`
- **Acceptance Criteria:** `GET` returns user budget; `POST/PUT` sets budget and returns updated value.
- **Dependencies:** Tasks 10–15, 16–17
- **Rollback:** Revert file
- **Estimated time:** 20–25 minutes

### Task 29: Budget page
- **Objective:** Build `/budget` page that reads/writes via API.
- **Files to modify/create:** `app/(dashboard)/budget/page.tsx`
- **Acceptance Criteria:** User can set a monthly budget; value persists and is displayed on page refresh.
- **Dependencies:** Task 28
- **Rollback:** Remove the page file
- **Estimated time:** 25–30 minutes

### Task 30: Onboarding start page
- **Objective:** Implement `/onboarding` page (simple step list/CTA).
- **Files to modify/create:** `app/onboarding/page.tsx`
- **Acceptance Criteria:** Page exists and renders; reachable directly; no runtime errors.
- **Dependencies:** Task 4
- **Rollback:** Remove file
- **Estimated time:** 15–20 minutes

### Task 31: Onboarding middleware check
- **Objective:** Redirect logged-in users without `onboarding_completed` to `/onboarding`.
- **Files to modify/create:** `middleware.ts` (extend logic)
- **Acceptance Criteria:** New account navigating to `/dashboard` is redirected to `/onboarding` until completed flag is set.
- **Dependencies:** Tasks 18, 30
- **Rollback:** Revert the change
- **Estimated time:** 15–20 minutes

### Task 32: E2E: subscriptions happy-path
- **Objective:** Add Playwright test for create/list/edit/delete subscription.
- **Files to modify/create:** `tests/e2e/subscriptions.spec.ts`
- **Acceptance Criteria:** Test passes locally, covering full CRUD happy-path.
- **Dependencies:** Tasks 26–27
- **Rollback:** Remove spec file
- **Estimated time:** 25–30 minutes

### Task 33: E2E: dashboard smoke
- **Objective:** Add Playwright test for dashboard render & metrics presence.
- **Files to modify/create:** `tests/e2e/dashboard.spec.ts`
- **Acceptance Criteria:** Test passes with selectors for metric cards and progress bar.
- **Dependencies:** Tasks 22–23
- **Rollback:** Remove spec file
- **Estimated time:** 20–25 minutes

### Task 34: E2E: onboarding redirect
- **Objective:** Add Playwright test to assert onboarding redirect rules.
- **Files to modify/create:** `tests/e2e/onboarding.spec.ts`
- **Acceptance Criteria:** When `onboarding_completed=false`, navigating to `/dashboard` redirects to `/onboarding`.
- **Dependencies:** Task 31
- **Rollback:** Remove spec file
- **Estimated time:** 20–25 minutes

---

## Phase 5: Polish

### Task 35: Accessibility Skip Nav
- **Objective:** Add `components/accessibility/skip-nav.tsx` and render in layout.
- **Files to modify/create:** `components/accessibility/skip-nav.tsx`, update `app/layout.tsx`
- **Acceptance Criteria:** Skip link appears on focus and jumps to `#main-content`.
- **Dependencies:** Task 4
- **Rollback:** Remove component and layout import
- **Estimated time:** 15–20 minutes

### Task 36: Basic security headers middleware
- **Objective:** Add `middleware/security.ts` with minimal headers (HSTS, X-Frame-Options, X-Content-Type-Options).
- **Files to modify/create:** `middleware/security.ts`, optional import in `middleware.ts`
- **Acceptance Criteria:** Response headers include the configured security headers in dev requests.
- **Dependencies:** Task 18
- **Rollback:** Remove file and related import
- **Estimated time:** 20–25 minutes

### Task 37: Error boundary + empty states
- **Objective:** Add error boundary and empty-state components and wire into pages.
- **Files to modify/create:** `components/common/error-boundary.tsx`, `components/common/empty-state.tsx`, imports in dashboard/subscriptions pages
- **Acceptance Criteria:** Intentional error renders boundary; empty list shows empty state.
- **Dependencies:** Tasks 22–23
- **Rollback:** Remove files and imports
- **Estimated time:** 20–25 minutes

### Task 38: `updated_at` triggers sanity check
- **Objective:** Verify triggers exist for users/subscriptions/budgets and add if missing (idempotent migration).
- **Files to modify/create:** New SQL migration/snippet for triggers
- **Acceptance Criteria:** Updating rows changes `updated_at` automatically.
- **Dependencies:** Tasks 10–12
- **Rollback:** Drop triggers or re-run `supabase db reset`
- **Estimated time:** 15–20 minutes

### Task 39: Smoke CI test run
- **Objective:** Run full Playwright suite locally to simulate CI.
- **Files to modify/create:** None (command execution)
- **Acceptance Criteria:** All e2e specs from Tasks 21, 32–34 pass; flakiness noted if any.
- **Dependencies:** Tasks 21, 32–34
- **Rollback:** Temporarily xfail or skip flaky tests; revert failing spec as needed
- **Estimated time:** 20–30 minutes

---

## How to Use This in GitHub

1. Add this file to your repo (e.g., `docs/mvp-plan.md`).  
2. Create **Milestones**: Setup, Database, Authentication, Core Features, Polish.  
3. Create a **Project (Beta)** board and add columns: *Todo*, *In Progress*, *In Review*, *Done*.  
4. For each task, create a GitHub Issue with the task block as the description and set the Milestone to the corresponding phase.  
5. After each task, run verification per **Acceptance Criteria** and, if needed, apply **Rollback**.

