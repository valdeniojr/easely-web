# Student Information Editing Specification

**Approved**: 2026-11-27 - user: "Sim"

## Problem Statement

Administrators can currently edit only a student's email from the Students tab. They need to update the student's name, monthly amount, and due day in one place. Changes must also be reflected in every existing charge, including paid charges, using the current discount configuration.

## Goals

- [ ] Let an administrator edit a student's name, email, monthly amount, and due day from the Students tab.
- [ ] Keep all monthly charges for the student consistent with the edited student details and current discount setting.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Editing phone number or student active status | Not requested |
| Creating, deleting, or manually changing an individual charge | Separate charge-management behavior |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Which charges are affected | All charges for the student, including paid charges | User selected "Todas" | y |
| Which discount percentage is used | Current percentage in Settings for every updated charge | User: "Aplicar para todos na configuração" | y |
| How editing is opened | A row action button with a pencil icon | User: "Um botão com icone de lapis" | y |
| How discount amount is calculated | Recalculate each charge using its new base amount and due date, current settings percentage, and existing payment date | Matches the charge-generation and early-payment rules | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Edit student information ⭐ MVP

**User Story**: As an administrator, I want to edit a student's name, email, monthly amount, and due day so that the student record and their charges remain current.

**Why P1**: This is the complete requested capability.

**Acceptance Criteria**:

1. WHEN an administrator activates the pencil edit button for a student THEN the system SHALL open the edit form populated with that student's current name, email, monthly amount, and due day.
2. WHEN an administrator saves valid edits THEN the system SHALL persist the four student fields and update every monthly charge for that student, including paid charges.
3. WHEN charges are updated THEN the system SHALL use the current early-discount percentage from Settings and recalculate each charge's base amount, due date, discount amount, and amount due.
4. IF an edit contains an invalid name, email, amount, or due day THEN the system SHALL reject the update and show a validation error without changing the student or charges.
5. IF the student does not belong to the authenticated administrator THEN the system SHALL return not found and change no data.
6. IF saving the student or charge updates fails THEN the system SHALL report the failure and avoid a partial update.

**Independent Test**: Open a student's edit form, change the four fields, save, and confirm the student and all associated charges reflect the selected values and current discount configuration.

---

## Edge Cases

- IF the selected day exceeds the number of days in a charge's month THEN the system SHALL use that month's final calendar day, matching charge generation.
- IF a charge is paid before its updated due date THEN the discount SHALL apply using the current configured percentage.
- IF a charge is unpaid or was paid on/after its updated due date THEN its amount due SHALL be the full updated base amount.
- IF charge updates cannot be made atomically with the student update THEN no partial update is permitted.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| STUDENT-01 | P1: Edit student information | Execute | Implementing |
| STUDENT-02 | P1: Edit student information | Execute | Implementing |
| STUDENT-03 | P1: Edit student information | Execute | Implementing |
| STUDENT-04 | P1: Edit student information | Execute | Implementing |
| STUDENT-05 | P1: Edit student information | Execute | Implementing |
| STUDENT-06 | P1: Edit student information | Execute | Implementing |

**Coverage:** 6 total, 6 mapped to tasks, 0 unmapped.

---

## Sources

- User request: "Faça uma funcionalidade na aba de usuario para conseguir editdar suas informações nome, email, vencimento, valor"
- User decisions: all charges; row action with pencil icon; current Settings discount percentage applied to all.
- Existing project behavior: `src/app/api/charges/route.ts` calculates due dates, discounts, and amounts for monthly charges.

---

## Success Criteria

- [ ] An administrator can edit all four requested fields from the Students tab.
- [ ] The persisted student and every associated charge show consistent updated values.
- [ ] Invalid input and failed persistence leave both the student and charges unchanged.
