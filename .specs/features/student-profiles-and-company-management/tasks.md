# Student Profiles and Company Management Tasks

## Execution Protocol

Implement with `tlc-spec-driven` and follow its Execute gates. The user has a standing instruction: **no commits**. The workspace also has no Git repository, so no per-task commits or HEAD-based proof runner are possible. Record this limitation instead of initializing Git or making commits.

---

**Design**: `.specs/features/student-profiles-and-company-management/design.md`
**Status**: Partial - implementation complete locally; production migration and database/browser verification pending
**Approved**: 2026-11-27 - user: "Apenas implemente"
**Build**: `npm run build`; `npx tsc --noEmit`; `npm run lint`
**Run unit**: `npx vitest run`
**Run database**: `npx supabase test db`

> Environment note: Supabase local database tests require Docker. Docker is not installed in the current environment. Do not claim the RLS/migration tests passed until a compatible container runtime is available.

> Build note: `next build` compiles the application but cannot complete in this restricted-network environment because `next/font/google` cannot fetch Inter from Google Fonts.

## Test Coverage Matrix

> Generated from repository inspection and the approved spec. No `AGENTS.md`, contributor test guide, test runner, or project test files were found. Coverage follows the strong spec-driven default and the user's approved choice to add Vitest and Supabase local tests.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domain helpers (charge status, date bounds, deterministic demo generation) | unit | All branches; paid/overdue/today/upcoming, month-end due dates, deterministic rerun | `src/**/*.test.ts` | `npx vitest run` |
| Next.js API routes | integration | Company owner, active company, unauthenticated, invalid payload, unknown/cross-company IDs, success/error responses for each route | `src/**/*.test.ts` | `npx vitest run` |
| Database schema and RLS | integration | Migration on clean schema; ownership isolation; FK integrity; company read/write separation; Storage object owner/path policies | `supabase/tests/*.test.sql` | `npx supabase test db` |
| React user flows | browser walk | Overview navigation, profile empty/history states, company create/switch, branding persistence, invalid logo feedback | Chrome DevTools MCP manual walk | manual browser walk |
| Script | integration | 12 seeded students, six months each, required status mixture, rerun no duplicates, unrelated rows unchanged, invalid safeguards before writes | `scripts/seed-demo-data.test.ts` | `npx vitest run` |

## Gate Check Commands

> Generated from current project scripts and approved test strategy.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Domain/API/script unit and mocked integration tests | `npx vitest run` |
| Full | Database/schema/RLS changes | `npx supabase test db` |
| Build | Each completed phase | `npm run lint`; `npx tsc --noEmit`; `npm run build`; `npx vitest run`; and `npx supabase test db` when local Docker is available |

## Execution Plan

Phases execute sequentially. No commits will be created, per the standing user instruction.

### Phase 1: Persistence and isolation

```
T1 → T2 → T3 → T4
```

### Phase 2: Company and student APIs

```
T5 → T6 → T7 → T8 → T9
```

### Phase 3: User flows

```
T10 → T11 → T12 → T13
```

### Phase 4: Presentation seed

```
T14
```

## Task Breakdown

### T1: Add Vitest configuration

**What**: Add Vitest and its minimal TypeScript/Next-compatible configuration and npm script.
**Where**: `package.json`, `vitest.config.ts` (configuration deliverable)
**Depends on**: None
**Reuses**: Existing TypeScript configuration.
**Requirement**: Test strategy approved in spec.

**Done when**:
- [ ] `npm test` runs Vitest and reports no tests before feature tests exist.
- [ ] TypeScript, lint, and build pass.

**Tests**: none
**Gate**: build

### T2: Create company and company-scoped billing migration

**What**: Add owned companies, migrate each current administrator's profile/settings and rows into an initial company, add company keys to students/charges/reminder logs, and replace owner-only RLS with ownership/company integrity policies.
**Where**: one new `supabase/migrations/*_company_workspaces.sql`
**Depends on**: T1
**Reuses**: Existing tables and FK/RLS conventions in `supabase/migrations/20261126233300_easely_billing_core.sql`.
**Requirement**: COMPANY-01, COMPANY-02, COMPANY-06

**Done when**:
- [ ] Existing users each receive one initial company and all their existing student, charge, reminder, and discount data maps to it.
- [ ] Composite foreign keys prevent a charge/reminder from referencing a different company's student.
- [ ] RLS permits only the owning administrator and protects cross-company reads/writes.
- [ ] `npx supabase test db` passes when Docker is available; otherwise document the blocked gate.

**Tests**: integration
**Gate**: full

### T3: Add migration and RLS pgTAP coverage

**What**: Test backfill, constraints, and owner/company isolation against local Supabase.
**Where**: one `supabase/tests/company_isolation.test.sql`
**Depends on**: T2
**Reuses**: Supabase pgTAP test conventions.
**Requirement**: COMPANY-02, COMPANY-06, STUDENT-05

**Done when**:
- [ ] Tests prove owner A cannot read/update owner B's company or student/charge rows.
- [ ] Tests prove company A data does not appear under company B for the same owner.
- [ ] `npx supabase test db` passes when Docker is available.

**Tests**: integration
**Gate**: full

### T4: Add active-company resolver

**What**: Resolve authenticated user and validate selected company cookie on every scoped request.
**Where**: `src/lib/supabase/active-company.ts`
**Depends on**: T2
**Reuses**: `getAuthenticatedSupabase`.
**Requirement**: COMPANY-02, COMPANY-06

**Done when**:
- [ ] Resolver returns owner/company context only when ownership is valid.
- [ ] Missing and invalid company selection return stable typed outcomes.
- [ ] Vitest covers valid, missing, malformed, and cross-owner company IDs.

**Tests**: unit
**Gate**: quick

### T5: Add company listing and creation API

**What**: List owned companies and create a validated company; first company becomes active.
**Where**: `src/app/api/companies/route.ts`
**Depends on**: T4
**Reuses**: Existing API JSON validation and `NextResponse` patterns.
**Requirement**: COMPANY-01

**Done when**:
- [ ] Authenticated owner can list and create companies.
- [ ] Invalid name and unauthenticated calls return documented status codes.
- [ ] Created company is persisted and marked active through the selection flow.
- [ ] Vitest covers success and error branches.

**Tests**: integration
**Gate**: quick

### T6: Add active-company selection API

**What**: Validate ownership and set/clear the HttpOnly SameSite active-company cookie.
**Where**: `src/app/api/companies/active/route.ts`
**Depends on**: T4
**Reuses**: Next.js cookie response patterns.
**Requirement**: COMPANY-02, COMPANY-06

**Done when**:
- [ ] Owned company selection persists across reloads.
- [ ] Unknown and foreign company IDs cannot be selected.
- [ ] Vitest verifies cookie flags and denial cases.

**Tests**: integration
**Gate**: quick

### T7: Add company identity API and logo policy

**What**: Update name, validated primary color, and image logo path for the active company.
**Where**: `src/app/api/companies/[id]/route.ts` (API) and one new storage policy migration for logo objects.
**Depends on**: T4, T2
**Reuses**: Existing settings request validation; company folder conventions from design.
**Requirement**: COMPANY-03, COMPANY-04, COMPANY-05, COMPANY-06

**Done when**:
- [ ] Owner-only update persists name and valid hex color.
- [ ] Upload rejects unsupported MIME type and oversized images without replacing the saved logo.
- [ ] Cross-owner updates/uploads fail.
- [ ] Vitest and pgTAP cover input and access rules.

**Tests**: integration
**Gate**: full

### T8: Add student profile API

**What**: Extend the student detail endpoint to return company-scoped student data and all monthly charges.
**Where**: `src/app/api/students/[id]/route.ts`
**Depends on**: T4, T2
**Reuses**: Existing PATCH endpoint and charge schema.
**Requirement**: STUDENT-02, STUDENT-03, STUDENT-04, STUDENT-05

**Done when**:
- [ ] Response includes student identity and ordered monthly charges with amounts/dates.
- [ ] Charge status distinguishes paid, overdue, due today, and upcoming using São Paulo date.
- [ ] Empty history and missing/cross-company student are handled as specified.
- [ ] Vitest covers each status and failure branch.

**Tests**: integration
**Gate**: quick

### T9: Scope dashboard, charges, and reminders APIs

**What**: Use active company for dashboard metrics, charge generation/payment, and email reminders.
**Where**: `src/app/api/dashboard/route.ts`, `src/app/api/charges/route.ts`, `src/app/api/charges/[id]/payment/route.ts`, `src/app/api/reminders/route.ts`
**Depends on**: T4, T2
**Reuses**: Current business rules, retaining payment/email behavior.
**Requirement**: COMPANY-02

**Done when**:
- [ ] Every query/mutation uses the validated active company and persists `company_id`.
- [ ] Discount reads from selected company settings.
- [ ] Vitest verifies company scope for each affected route.

**Tests**: integration
**Gate**: quick

### T10: Scope student list and edit APIs

**What**: Ensure student creation/list/update reads and writes only the active company.
**Where**: `src/app/api/students/route.ts`, `src/app/api/students/[id]/route.ts`
**Depends on**: T4, T2
**Reuses**: Existing student CRUD and transactional update RPC.
**Requirement**: COMPANY-02, STUDENT-05

**Done when**:
- [ ] New student rows use the active company.
- [ ] List/update cannot access students in another active company.
- [ ] Existing atomic charge recalculation remains company-scoped.
- [ ] Vitest and pgTAP cover the scope boundary.

**Tests**: integration
**Gate**: full

### T11: Connect workspace switcher to company API

**What**: Load owned companies, create a company from the selector, switch active company, and refresh the dashboard.
**Where**: `src/app/(dashboard)/components/ui/WorkspaceSwitcher.tsx`
**Depends on**: T5, T6
**Reuses**: Existing selector/accessibility behavior.
**Requirement**: COMPANY-01, COMPANY-02

**Done when**:
- [ ] Empty, loading, selected, and API error states are visible and usable.
- [ ] Selection persists after reload and refreshes company-scoped content.
- [ ] Browser walk verifies create, switch, and persistence.

**Tests**: browser walk
**Gate**: build

### T12: Add company identity controls in settings

**What**: Add name, logo upload/remove, primary color preview/save, and preserve discount/theme controls.
**Where**: `src/app/(dashboard)/settings/page.tsx`
**Depends on**: T7
**Reuses**: Existing settings form and shared Input/Button components.
**Requirement**: COMPANY-03, COMPANY-04, COMPANY-05

**Done when**:
- [ ] Saved identity loads after reload and updates the active company branding.
- [ ] Invalid logo and API failure preserve current saved values and show an inline error.
- [ ] Browser walk verifies valid update and invalid upload.

**Tests**: browser walk
**Gate**: build

### T13: Apply active company branding to app shell

**What**: Load the active company's name/logo/color into the authenticated layout and primary theme token.
**Where**: `src/app/(dashboard)/layout.tsx`
**Depends on**: T7, T6
**Reuses**: Existing theme variables and sidebar/workspace shell.
**Requirement**: COMPANY-03

**Done when**:
- [ ] Logo/name/color reflect active company after switch and reload.
- [ ] Missing logo falls back to Easely mark.
- [ ] Build and browser walk pass in light/dark modes.

**Tests**: browser walk
**Gate**: build

### T14: Link recent students to profiles and render profile page

**What**: Make recent-student entries navigable and build a profile page with student data, billing history, status labels, loading/error/empty states.
**Where**: `src/app/(dashboard)/overview/components/UsersDataTable.tsx`, `src/app/(dashboard)/students/[id]/page.tsx`, one profile UI component
**Depends on**: T8
**Reuses**: `Status`, `formatAmount`, existing responsive table patterns.
**Requirement**: STUDENT-01, STUDENT-02, STUDENT-03, STUDENT-04, STUDENT-05

**Done when**:
- [ ] Mobile and desktop can navigate from recent students to the matching profile.
- [ ] Profile displays all required details and monthly charge statuses.
- [ ] Empty and not-found states are visible without cross-company data.
- [ ] Browser walk covers navigation, history, and empty/not-found flows.

**Tests**: browser walk
**Gate**: build

### T15: Create idempotent demo-data script

**What**: Add a guarded Node script creating 12 deterministic demo students and six months of charges for one explicitly selected company.
**Where**: `scripts/seed-demo-data.mjs`, `scripts/seed-demo-data.test.ts`
**Depends on**: T2, T1
**Reuses**: Supabase JS client and billing rules.
**Requirement**: DEMO-01, DEMO-02, DEMO-03, DEMO-04, DEMO-05

**Done when**:
- [ ] Requires service-role key, explicit company ID, and explicit confirmation flag before writes.
- [ ] Generates deterministic paid, overdue, due-today, and upcoming charges.
- [ ] Rerun creates no duplicates and never deletes or updates unrelated records.
- [ ] Vitest covers seed plan generation and missing/invalid safeguards.
- [ ] Integration walk against a disposable local company verifies counts and rerun behavior when Docker is available.

**Tests**: integration
**Gate**: full

## Checks

**C1** - Recent-student action opens that student's profile (STUDENT-01, AC 1).
Proof: browser walk - overview action opens matching student profile.

**C2** - Profile shows name, email, optional phone, monthly amount, and due day (STUDENT-02, AC 2).
Proof: browser walk - profile displays required student fields.

**C3** - Profile lists monthly charges with month, due date, amount, and paid/overdue/today/upcoming status (STUDENT-03, AC 3).
Proof: browser walk - seeded billing states appear with correct labels.

**C4** - Student with no charges shows explicit empty state (STUDENT-04, AC 4).
Proof: browser walk - empty history message is visible.

**C5** - Missing or cross-company student returns not-found without data exposure (STUDENT-05, AC 5).
Proof: run database | cross-company profile query returns no row

**C6** - Creating company persists it and lists it in switcher (COMPANY-01, AC 1).
Proof: browser walk - created company appears in workspace selector.

**C7** - Switching company changes the scope for all listed company data (COMPANY-02, AC 2).
Proof: browser walk - distinct company records disappear and reappear after switching.

**C8** - Saving name/logo/color persists after reload (COMPANY-03, AC 3).
Proof: browser walk - saved branding remains after reload.

**C9** - Invalid/oversized logo is rejected without replacing current logo (COMPANY-04, AC 4).
Proof: browser walk - invalid upload error leaves saved logo unchanged.

**C10** - Save failure preserves last saved company identity (COMPANY-05, AC 5).
Proof: browser walk - simulated API failure shows error and saved values remain.

**C11** - Non-owner cannot access company data/settings (COMPANY-06, AC 6).
Proof: run database | company owner RLS rejects foreign owner

**C12** - Script adds 12 demo students and six months of charges each (DEMO-01, AC 1).
Proof: run unit | seed plan contains 12 students and 72 charge rows

**C13** - Rerun does not duplicate demo students or charges (DEMO-02, AC 2).
Proof: run database | second seed run leaves demo row counts unchanged

**C14** - Seed charges contain paid, overdue, due-today, and upcoming examples (DEMO-03, AC 3).
Proof: run unit | seed plan contains all four charge states

**C15** - Missing/invalid company id stops before writes (DEMO-04, AC 4).
Proof: run unit | invalid company id exits before client writes

**C16** - Existing unrelated records remain unchanged (DEMO-05, AC 5).
Proof: run database | unrelated record snapshot remains unchanged after seed

**C17** - Dashboard/settings/profile loading states use content skeletons and expose busy state (UX-01, AC 1).
Proof: browser walk - throttled load exposes aria-busy skeletons.

**C18** - Brief interaction motion is disabled when reduced motion is requested (UX-02, AC 2).
Proof: browser walk - reduced-motion emulation removes nonessential animation.

## Handoff

**Settled mid-build:** User selected owner-admin company model: "1". User approved Vitest and Supabase local tests: "Siga sua recomendação".
**Dispatched:** none.
**Walked:** pending.

## Execution Record

- Vitest configured; `npm test`: 4 files, 9 tests passed.
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: blocked at `next/font/google` network fetch for Inter; code compilation succeeded.
- `npx supabase test db`: blocked because the local database is not running and Docker is unavailable. A later attempt also hit sandbox restrictions writing Supabase CLI telemetry under the user profile.
- Browser walkthrough: not completed because the available browser session has no authenticated administrator account.
- Production database: migration intentionally not applied. The user approved implementation, not a production schema migration for this feature.
- No commits created, as instructed.
