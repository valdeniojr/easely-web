# Student Information Editing Tasks

**Approved**: 2026-11-27 - user: "Faça meu amigo, eu AUTORIZO. sem commits"

The user authorized proceeding without commits. The project directory has no `.git` repository, and Python is not available to run the skill's deterministic scripts; lint, TypeScript, and build remain available.

## Gate Check Commands

| Gate | Commands |
| --- | --- |
| Build | `npm run lint`; `npx tsc --noEmit`; `npm run build` |

## Execution Plan

### T1: Add atomic student and charge update

**Requirements**: STUDENT-02, STUDENT-03, STUDENT-04, STUDENT-05, STUDENT-06
**Files**: `supabase/migrations/<timestamp>_update_student_and_charges.sql`, `src/app/api/students/[id]/route.ts`
**Tests**: No test runner is configured in this project.
**Gate**: Build
**Done when**: Authenticated valid edits update the owned student and all its monthly charges atomically, using the current profile discount percentage; invalid or unauthorized edits change no rows.

### T2: Edit all requested fields from the Students tab

**Requirements**: STUDENT-01, STUDENT-04
**Files**: `src/app/(dashboard)/students/page.tsx`, `src/app/(dashboard)/students/components/ui/StudentsTable.tsx`
**Tests**: No test runner is configured in this project.
**Gate**: Build
**Done when**: The pencil action opens a populated form for name, email, monthly amount, and due day; saving sends all fields and refreshes the list; validation and server errors remain visible.

## Checks

1. STUDENT-01: the pencil action opens a populated edit form. **Proof**: browser walkthrough after build.
2. STUDENT-02: valid edits persist student and charge fields. **Proof**: authenticated browser walkthrough against the connected app database.
3. STUDENT-03: all charges use the current configured discount and recomputed amounts. **Proof**: inspect charge rows after authenticated walkthrough.
4. STUDENT-04: invalid input is rejected and data stays unchanged. **Proof**: submit invalid form and inspect saved values.
5. STUDENT-05: a different owner's student cannot be updated. **Proof**: database function ownership guard review and request result.
6. STUDENT-06: transaction errors do not leave partial state. **Proof**: database transaction function review and failure-path exercise.

**Build**: `npm run lint`; `npx tsc --noEmit`; `npm run build`

## Handoff

**Dispatched**: none
**Implemented locally**: T1 and T2. `npm run lint`, `npx tsc --noEmit`, and `npm run build` passed.
**Walked**: blocked at `/students` because the app redirected to `/sign-in`; no credentials were entered. Console on the sign-in page had no errors or warnings.
**Remote migration**: not applied. The RPC is required before the authenticated edit flow can work against Supabase.
**Skill gates**: Python scripts could not run because Python is unavailable. The target folder has no Git repository; the user authorized proceeding without commits.
