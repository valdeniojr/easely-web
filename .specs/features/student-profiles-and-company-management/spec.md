# Student Profiles and Company Management Specification

**Approved**: 2026-11-27 - user: "Aprovo, dale"

## Problem Statement

The overview lists recent students without a way to inspect their billing history. The workspace switcher is currently presentational, and settings do not let an administrator create/select companies or manage company identity. The project also needs reproducible demo data for presentations.

## Goals

- [ ] Let an administrator open a student profile from the recent-students table and inspect student details and monthly charges by status.
- [ ] Let an administrator create and switch between multiple companies, keeping each company's students and billing data isolated.
- [ ] Let an administrator update each company's name, logo, and primary color from settings.
- [ ] Provide a repeatable, non-destructive script that creates presentation data for the selected company.
- [ ] Keep the overview, company selector, settings, and student profile fluid with loading skeletons and restrained interaction motion.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Inviting other administrators or assigning company roles | Not requested |
| Editing student data from the profile | Existing student edit flow is separate |
| Custom domains or public company pages | Not requested |
| Removing demo data automatically | The requested script is additive and must preserve existing data |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Company membership | Each administrator can own multiple companies and switch between them; data belongs to the selected company | The existing WorkspaceSwitcher implies selection, while the current profile model only supports one workspace | y - user approved the recommended option |
| Company logo | Upload an image to Supabase Storage | Avoids depending on an externally hosted URL | y - user approved the recommended option |
| Company color | One primary color per company, selected with a color input and preview | Covers the request with a small, clear design surface | y - user approved the recommended option |
| Demo data size | Add 12 students and six months of charges for the selected company, preserving current data | Supports a populated presentation without replacing real data | y - user approved the recommended option |
| Demo billing distribution | Generate a deterministic mixture of paid, overdue, due-today, and upcoming charges with reproducible names and amounts | Makes the profile and dashboard states demonstrable on repeated runs | Agent default; can be clarified before approval |
| Company switch effects | All company-scoped dashboard, student, payment, reminder, and settings data follows the selected company | Required for meaningful multi-company separation | Agent default from the requested company selector behavior |
| Test strategy | Vitest for application/domain/API behavior and Supabase local SQL tests for schema/RLS, plus browser walk | User chose the recommended automated coverage path | y - user: "Siga sua recomendação" |

**Open questions:** none. The demo data distribution and company scoping defaults are included for user review in this spec.

---

## User Stories

### P1: Inspect student billing profile ⭐ MVP

**User Story**: As an administrator, I want to open a student profile from recent students so I can see the student's information and payment history.

**Why P1**: The overview table currently has a decorative arrow but no navigation.

**Acceptance Criteria**:

1. WHEN an administrator activates a student row or its navigation control in “Alunos recentes” THEN the system SHALL open that student's profile.
2. WHEN an administrator opens an existing student profile THEN the system SHALL show the student's name, email, phone when present, monthly amount, and due day.
3. WHEN an administrator views a student profile THEN the system SHALL list that student's monthly charges with reference month, due date, amount due or paid, and status (paid, overdue, due today, or upcoming).
4. IF the student has no charges THEN the system SHALL show an explicit empty billing-history state.
5. IF the student does not belong to the active company or cannot be found THEN the system SHALL show a not-found response without exposing another company's data.

**Independent Test**: Open a recent student from overview and verify the profile and charge states; verify an empty student and a student from another company cannot expose billing data.

### P2: Manage companies and identity

**User Story**: As an administrator, I want to create and switch companies and manage each company's name and visual identity so the app reflects the business I am managing.

**Why P2**: The existing workspace control is not connected to company records, and company-level settings are missing.

**Acceptance Criteria**:

1. WHEN an administrator creates a company with a valid name THEN the system SHALL persist it and make it available in the workspace switcher.
2. WHEN an administrator selects a company in the workspace switcher THEN the system SHALL use that company as the scope for dashboard, students, charges, reminders, and company settings.
3. WHEN an administrator changes the active company's name, logo, or primary color THEN the system SHALL persist and display the updated identity after reload.
4. IF a logo upload is not an accepted image or exceeds the documented size limit THEN the system SHALL reject it and preserve the previously saved logo.
5. IF saving company details fails THEN the system SHALL show an actionable error and preserve the last saved values.
6. WHILE an administrator accesses a company they do not own THEN the system SHALL deny access to its settings and data.

**Independent Test**: Create two companies, switch between them, add distinct data, and verify settings and student/billing lists remain isolated and branding persists.

### P3: Generate presentation data

**User Story**: As a project presenter, I want a repeatable script to populate a selected company with demo students and varied billing states without deleting existing records.

**Why P3**: Realistic presentation data makes the dashboard and student profiles demonstrable.

**Acceptance Criteria**:

1. WHEN an operator runs the demo-data script for a company THEN the system SHALL add 12 clearly identified demo students and six months of charges per student.
2. WHEN the same demo-data script is rerun for the same company THEN the system SHALL not create duplicate demo students or charges.
3. WHEN the script adds charges THEN it SHALL produce a deterministic mixture of paid, overdue, due-today, and upcoming statuses.
4. IF the company identifier is missing or invalid THEN the script SHALL stop with a clear error before writing data.
5. The system SHALL preserve all records that are not created by the demo-data script.

**Independent Test**: Run the script twice against a demo company, verify 12 demo students and their six-month charge history with all required statuses, and verify preexisting rows remain unchanged.

### P4: Keep the interface fluid and accessible

**User Story**: As an administrator, I want clear loading feedback and subtle interaction motion so the dashboard feels responsive without distracting from financial information.

**Acceptance Criteria**:

1. WHILE dashboard, company settings, or student profile data is loading THEN the system SHALL show content-shaped skeletons and expose the loading state to assistive technology.
2. WHEN company selection or profile content changes THEN the system SHALL use a brief transition, and SHALL disable nonessential motion when `prefers-reduced-motion: reduce` is active.

**Independent Test**: Throttle the browser network and inspect loading placeholders and company/profile transitions with and without reduced motion enabled.

---

## Edge Cases

- IF an administrator has no companies THEN the workspace control SHALL offer company creation and the dashboard SHALL show an empty-company state.
- IF a company logo is removed THEN the system SHALL show the default Easely mark.
- IF a student profile has no email or phone THEN those fields SHALL show an explicit unavailable value.
- IF a due date falls on a day not present in the reference month THEN the charge SHALL use the last calendar day of that month, consistent with the current billing rule.
- IF demo data already exists for a company THEN rerunning the script SHALL be idempotent and leave unrelated data untouched.

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| STUDENT-01 | P1: Inspect student billing profile | Design | Pending |
| STUDENT-02 | P1: Inspect student billing profile | Design | Pending |
| STUDENT-03 | P1: Inspect student billing profile | Design | Pending |
| STUDENT-04 | P1: Inspect student billing profile | Design | Pending |
| STUDENT-05 | P1: Inspect student billing profile | Design | Pending |
| COMPANY-01 | P2: Manage companies and identity | Design | Pending |
| COMPANY-02 | P2: Manage companies and identity | Design | Pending |
| COMPANY-03 | P2: Manage companies and identity | Design | Pending |
| COMPANY-04 | P2: Manage companies and identity | Design | Pending |
| COMPANY-05 | P2: Manage companies and identity | Design | Pending |
| COMPANY-06 | P2: Manage companies and identity | Design | Pending |
| DEMO-01 | P3: Generate presentation data | Design | Pending |
| DEMO-02 | P3: Generate presentation data | Design | Pending |
| DEMO-03 | P3: Generate presentation data | Design | Pending |
| DEMO-04 | P3: Generate presentation data | Design | Pending |
| DEMO-05 | P3: Generate presentation data | Design | Pending |
| UX-01 | P4: Keep the interface fluid and accessible | Design | Pending |
| UX-02 | P4: Keep the interface fluid and accessible | Design | Pending |

**Coverage:** 18 total, 18 mapped to design/tasks, 0 unmapped.

## Sources

- User request: student profile from recent students, company creation/switching, company name/logo/color settings, and a script to add demo students.
- Existing `WorkspaceSwitcher` is currently presentational; existing `profiles` table represents one administrator profile and does not model company memberships.
- Existing `monthly_charges` schema stores per-student monthly charge, due date, payment status, and amount.

## Success Criteria

- [ ] An administrator can open a student's profile from overview and understand current and historical billing status.
- [ ] Multiple companies owned by the same administrator retain separate data and branding after switching and reload.
- [ ] The demo-data script is repeatable, scoped to one company, and does not alter unrelated records.
