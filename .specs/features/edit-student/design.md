# Student Information Editing Design

## Approach

Use the existing authenticated student edit API and modal. Extend the API to call one PostgreSQL function so the student fields and all related monthly charge snapshots update in a single database transaction. The function reads the current discount percentage from the authenticated administrator's profile, recomputes each charge's clipped due date, and recalculates discounts based on the updated due date and payment date. Keep database ownership enforced by `auth.uid()` and existing row-level security.

## Components

- Students page and table: show the pencil action and populate/save all four requested student fields.
- `PATCH /api/students/[id]`: validate the payload and invoke the transactional database function.
- Supabase migration: add the transaction function; grant execution only to authenticated users; preserve RLS ownership checks.

## Failure Handling

Invalid input is rejected before the database call. The database function raises on a missing/unauthorized student or failed update; PostgreSQL rolls back both student and charge updates together. The API returns a user-safe error without exposing database details.

## Data Rules

- Update all charge rows for the student, paid or unpaid.
- Replace each charge's stored early-discount percentage with the current profile setting.
- Recalculate `base_amount_cents`, `due_date`, `discount_amount_cents`, and `amount_due_cents`.
- A discount applies to paid charges only when their payment date is before the updated due date; for unpaid charges it applies while the updated due date is in the future in `America/Sao_Paulo`, matching charge generation.
- Clip due days to the last calendar day of each charge's reference month.
