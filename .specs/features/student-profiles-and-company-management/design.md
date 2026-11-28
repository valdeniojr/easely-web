# Student Profiles and Company Management Design

**Spec**: `.specs/features/student-profiles-and-company-management/spec.md`
**Status**: Approved

**Approved**: 2026-11-27 - user: "Aprovo"

---

## Architecture Overview

Add a `companies` table owned by an administrator. Add a verified active-company context to authenticated requests; the server resolves the selected company from a same-site cookie and checks ownership before every operation. Students, charges, and reminder records become company-scoped. The workspace selector and settings use company APIs, while all existing dashboard APIs read the same verified active-company context. Supabase RLS remains a second enforcement layer.

```mermaid
sequenceDiagram
    actor Admin
    participant UI as WorkspaceSwitcher / Settings
    participant API as Next.js API
    participant Auth as Supabase Auth + verified company context
    participant DB as Supabase Postgres + RLS
    Admin->>UI: Select or create company
    UI->>API: Request with session and selected company
    API->>Auth: Verify session and company ownership
    Auth->>DB: Query/update with company_id scope
    DB-->>API: Company-scoped records
    API-->>UI: Company, branding, students, charges
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Workspace switcher | `src/app/(dashboard)/components/ui/WorkspaceSwitcher.tsx` | Connect to list/create/select company API; retain existing accessible dropdown behavior |
| Recent students table | `src/app/(dashboard)/overview/components/UsersDataTable.tsx` | Make student name/row and arrow navigate to `/students/[id]` on mobile and desktop |
| Settings page | `src/app/(dashboard)/settings/page.tsx` | Add company identity form while preserving discount and theme settings |
| Supabase auth helper | `src/lib/supabase/authenticated.ts` | Resolve owner session and active company; reject missing or non-owned company |
| API patterns | `src/app/api/{dashboard,students,charges,reminders,settings}/route.ts` | Apply company scope consistently to all existing reads and writes |
| Charge schema and billing rules | `supabase/migrations/20261126233300_easely_billing_core.sql`, `src/app/api/dashboard/route.ts` | Preserve cent amounts, paid-at semantics, and São Paulo date status handling |

### Integration Points

| System | Integration Method |
| --- | --- |
| Next.js server APIs | Shared authenticated company resolver used by every company-scoped route |
| Supabase Postgres | Migration adds companies and `company_id`, composite constraints/indexes, and company-owner RLS |
| Supabase Storage | Public company-logo bucket with owner-checked company folder paths; company row stores logo path |
| Active company state | SameSite, HttpOnly cookie set by a company-selection endpoint; APIs validate it against authenticated ownership |
| Demo-data tool | Node script requiring Supabase URL, service role key, explicit company UUID, and an explicit demo-run confirmation flag |

---

## Components

### ActiveCompanyContext

- **Purpose**: Resolve the authenticated owner and validate the active company for each server request.
- **Location**: `src/lib/supabase/active-company.ts` (proposed)
- **Interfaces**: `getActiveCompany(request?)` returns `{ supabase, ownerId, companyId }` or a typed missing/unauthorized result.
- **Dependencies**: Existing authenticated Supabase client and active-company cookie.
- **Reuses**: `getAuthenticatedSupabase` from `src/lib/supabase/authenticated.ts`.

### Company API

- **Purpose**: List/create companies, select active company, and update active-company identity.
- **Location**: `src/app/api/companies/route.ts`, `src/app/api/companies/active/route.ts`, `src/app/api/companies/[id]/route.ts` (proposed).
- **Interfaces**: GET/POST list/create; PUT select; PATCH name/logo/color.
- **Dependencies**: Authenticated Supabase client, ownership validation, Storage upload policy.
- **Reuses**: Existing `NextResponse` request validation conventions.

### CompanyLogoUpload

- **Purpose**: Validate and upload a company image, then save its Storage object path.
- **Location**: Settings UI and company API (proposed).
- **Interfaces**: multipart image upload; accepted image MIME types and maximum size documented by implementation.
- **Dependencies**: Supabase Storage company-logo bucket and active-company resolver.
- **Reuses**: Existing settings form patterns.

### StudentProfilePage

- **Purpose**: Show one company's student details and monthly billing timeline.
- **Location**: `src/app/(dashboard)/students/[id]/page.tsx` and `src/app/api/students/[id]/route.ts` (proposed extension).
- **Interfaces**: GET returns student plus charges scoped to active company.
- **Dependencies**: Active-company context; charge status derived from `paid_at` and Brazil-local due date.
- **Reuses**: Existing student UI, amount formatting, and `Status` component.

### DemoDataSeed

- **Purpose**: Add deterministic and idempotent presentation students and charges for one explicit company.
- **Location**: `scripts/seed-demo-data.mjs` (proposed).
- **Interfaces**: Requires `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `--company-id <uuid>`, and `--confirm-demo-data`; optional configurable reference month is not in scope unless necessary for deterministic statuses.
- **Dependencies**: Supabase JS client and migration schema.
- **Reuses**: Existing cent-based charge model.

---

## Data Models

### Company

```typescript
interface Company {
  id: string;
  owner_id: string;
  name: string;
  logo_path: string | null;
  primary_color: string;
  early_discount_percent: number;
  created_at: string;
  updated_at: string;
}
```

### Student and MonthlyCharge

Existing fields remain; each row gains `company_id`. `owner_id` remains for owner-level audit and compatibility during staged migration, and a composite foreign key ties each row's `company_id` to a company owned by that same owner. Monthly charges remain unique by `(student_id, reference_month)` and additionally enforce company consistency with their student.

### Company identity and isolation

- Every company is owned by one `auth.users` user.
- Selected company cookie is a preference, not authorization; the server checks `companies.owner_id = auth.uid()` on every request.
- RLS policies verify row `company_id` belongs to `auth.uid()`; client-supplied IDs alone never grant access.
- Existing owner data migrates into an initial company so no student or charge becomes orphaned.
- Existing profile discount moves to the initial company and settings thereafter update the active company's discount.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| No active company selected | Prompt to create/select a company; APIs return a stable 409 code | User can establish a workspace |
| Cookie refers to another owner's company | Clear invalid cookie and return 403 | No cross-company data exposure |
| Student not in active company | Return 404 | Profile does not expose whether another company owns the ID |
| Company identity save/upload fails | Keep last saved branding and show an inline error | No false success or partial UI state |
| Seed missing explicit safeguards | Exit before any writes | Prevent accidental unscoped demo data |
| Seed rerun | Upsert deterministic IDs and unique student/month keys | No duplicate records |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| Current RLS policies scope students/charges to `owner_id = auth.uid()` but not an active company | `supabase/migrations/20261126233300_easely_billing_core.sql` | A UI-only selector would not isolate data | Add company-aware foreign keys and RLS, then route every API through the verified resolver |
| Dashboard and billing data are fetched in separate endpoints | `src/app/api/dashboard/route.ts`, `src/app/api/charges/route.ts`, `src/app/api/reminders/route.ts` | Missing one endpoint would leak records across active companies | Inventory and include every data endpoint in migration rollout and acceptance checks |
| `profiles` stores early discount at administrator scope | `supabase/migrations/20261126233300_easely_billing_core.sql` | Switching companies could apply the wrong discount | Copy initial setting to the initial company and update charge generation/settings to read company discount |
| Logo object policies can accidentally allow cross-company uploads | Supabase Storage `storage.objects` policies (new) | Unauthorized branding changes or object exposure | Restrict object path to company UUID and verify company owner in Storage policies |
| No test runner or test files are currently present | `package.json` | Company scope and status logic may not have automated regression coverage | Tasks phase must establish a test strategy before Execute, per TLC instructions |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Company data model | Companies owned directly by an administrator | Matches the user's choice and avoids unrequested team membership model |
| Active company storage | HttpOnly same-site cookie validated on every API request | Persists selection while treating cookie as untrusted input |
| Branding | Public logo object under owner-checked company path and one validated primary color | Logos are presentation assets; company data authorization remains in the app and Storage write policies |
| Demo data | Explicit Node script with service role key and confirmation flag; stable deterministic IDs | Avoids embedding privileged credentials and makes reruns safe |

---
