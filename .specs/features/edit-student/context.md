# Edit Student Context

**Gathered:** 2026-11-27
**Spec:** `.specs/features/edit-student/spec.md`
**Status:** Ready for specification approval

---

## Feature Boundary

Allow an administrator to edit a student's name, email, monthly amount, and due day from the Students tab. Saving these values also updates every existing monthly charge for that student, including paid charges.

---

## Implementation Decisions

### Existing charges

- User: "Todas" - edits apply to all charges for the student, including paid charges.
- Every updated charge uses the current early-discount percentage from Settings.
- Recalculate the base amount, due date, discount amount, and amount due consistently with charge generation and payment timing.

### Edit entry point

- User: "Um botão com icone de lapis" - provide an edit action with a pencil icon in the student row.

### Editable fields

- Name, email, due day, and monthly amount are editable.
- Other student fields are outside this feature.

### Agent's Discretion

- Preserve the existing student form and API patterns where they fit the requested behavior.
- Keep existing validation bounds for name, email, amount, and due day.

### Declined / Undiscussed Gray Areas → Assumptions

- None.

---

## Specific References

- Existing student list and edit modal in `src/app/(dashboard)/students/page.tsx`.
- Existing charge generation rules in `src/app/api/charges/route.ts`.
- Existing current early discount setting in `profiles.early_discount_percent`.

---

## Deferred Ideas

None - discussion stayed within the requested edit feature.
