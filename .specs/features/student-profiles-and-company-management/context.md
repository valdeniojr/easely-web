# Student Profiles and Company Management Context

**Gathered:** 2026-11-27
**Spec:** `.specs/features/student-profiles-and-company-management/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Deliver student profile navigation and billing history, multiple company creation/switching with per-company identity settings, and a repeatable additive demo-data script.

---

## Implementation Decisions

### Companies

- User approved multiple companies per administrator, selected through the existing workspace switcher.
- User chose "1": one owner administrator per company, without memberships or team roles.
- Company-scoped dashboard, students, charges, reminders, settings, and early-payment discount follow the active company.
- No multi-user membership or invitation capability is requested.

### Company identity

- User approved editing the company name, uploading a logo, and choosing one primary color.
- Logo upload uses Supabase Storage; exact upload size/type constraints will be selected during design from supported app conventions and platform limits.

### Demo data

- User approved generating 12 students with six months of billing per selected company, preserving existing data.
- Seed is deterministic and idempotent; it includes paid, overdue, due-today, and upcoming examples.
- Demo records will have a stable recognizable prefix so the script can safely detect its own records without touching user data.

### Agent's Discretion

- Use the smallest data model that keeps company ownership and row-level data isolation enforceable.
- Compute displayed charge status from paid_at and due_date using the existing Brazil-date rule.
- Company with no students and student with no charges receive explicit empty states.

### Declined / Undiscussed Gray Areas → Assumptions

- The administrator is the sole owner and operator for each company; teams and roles are deferred.
- A single primary color customizes the shared primary brand token for the active company.
- Demo data is generated locally/by script against an explicitly selected company and must not run automatically on production.

---

## Specific References

- Existing workspace selection UI: `src/app/(dashboard)/components/ui/WorkspaceSwitcher.tsx`.
- Existing recent-student table: `src/app/(dashboard)/overview/components/UsersDataTable.tsx`.
- Existing settings: `src/app/(dashboard)/settings/page.tsx`.

## Deferred Ideas

- Inviting users to companies and assigning roles.
- A UI to delete generated demo data.

## Settled During Implementation

- User requested the interface to be minimal, fluid, dynamic, animated, and use skeleton loaders. The revised design keeps the existing Easely palette and Inter type, uses content-shaped loading skeletons, limits entrance motion to a small number of interaction-driven reveals, and respects `prefers-reduced-motion`.
