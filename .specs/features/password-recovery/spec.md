# Password Recovery Specification

**Approved**: 2026-11-27 - user: "Sim"
**Inline Plan Approved**: 2026-11-27 - user: "Arroche"

## Problem Statement

The sign-in screen links to `/forget-password`, but that route does not exist. Users who forget their password cannot regain access without administrator help.

## Goals

- [ ] Let a user request a password recovery email from the sign-in flow.
- [ ] Let a user with a valid recovery session set a new password and return to sign-in.

## Out of Scope

| Feature | Reason |
| --- | --- |
| SMS or administrator-assisted recovery | Email recovery through the existing Supabase Auth provider is the requested flow |
| Custom recovery email templates or SMTP setup | Separate Supabase project configuration |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Recovery email provider | Supabase Auth | The app already uses Supabase Auth and its PKCE callback | y |
| Unknown-account response | Show the same confirmation as a known account | Prevents revealing whether an email is registered; documented Supabase behavior | y |
| Minimum new password length | 8 characters | Matches the existing sign-up form | y |
| Destination after changing password | Return to sign-in after ending the recovery session | User chose "Voltar ao login (Recomendado)" | y |
| Expired or invalid recovery link | Show a message and link back to request a new email | Keeps recovery recoverable without exposing auth internals | y |

**Open questions:** none - defaults are stated for spec approval.

---

## User Stories

### P1: Recover account access ⭐ MVP

**User Story**: As a user who forgot their password, I want to request a recovery email and choose a new password so that I can access my account again.

**Why P1**: This completes the existing sign-in screen's recovery entry point.

**Acceptance Criteria**:

1. WHEN a user activates "Esqueceu a senha?" THEN the system SHALL show an email recovery form at `/forget-password`.
2. WHEN a user submits a valid email address THEN the system SHALL request a Supabase Auth recovery email whose link returns through `/auth/callback` to `/update-password`.
3. WHEN a recovery request completes without a service error THEN the system SHALL show the same confirmation message regardless of whether the email has an account.
4. WHEN a valid recovery link is opened THEN the system SHALL exchange its PKCE code and show the new-password form to the authenticated recovery session.
5. WHEN a user submits matching passwords of at least 8 characters in a valid recovery session THEN the system SHALL update the password, sign out that session, and return the user to sign-in.
6. IF the new password has fewer than 8 characters or the confirmation differs THEN the system SHALL show a validation error and not call the password update.
7. IF Supabase rejects the recovery request or password update THEN the system SHALL show a safe error and keep the user on a usable recovery screen.
8. IF a recovery code is missing, invalid, or expired THEN the system SHALL return the user to `/forget-password` with instructions to request a new link.
9. WHILE no authenticated session exists THEN the system SHALL protect `/update-password` behind the existing sign-in guard.

**Independent Test**: From sign-in, request a recovery link, open it in the same browser, set matching valid passwords, and confirm the user returns to sign-in and can authenticate with the new password.

---

## Edge Cases

- IF the email is syntactically valid but has no account THEN the confirmation message remains identical and no account information is revealed.
- IF the recovery email provider is unavailable THEN show a generic request failure without exposing account existence.
- IF a recovery link has expired or was already exchanged THEN offer a fresh recovery request.
- IF the password update succeeds but ending the recovery session fails THEN do not report the password update as failed; provide a clear path back to sign-in.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| PASSREC-01 | P1: Recover account access | Execute | Verified |
| PASSREC-02 | P1: Recover account access | Execute | Verified |
| PASSREC-03 | P1: Recover account access | Execute | Verified |
| PASSREC-04 | P1: Recover account access | Execute | Verified |
| PASSREC-05 | P1: Recover account access | Execute | Verified |
| PASSREC-06 | P1: Recover account access | Execute | Verified |
| PASSREC-07 | P1: Recover account access | Execute | Verified |
| PASSREC-08 | P1: Recover account access | Execute | Verified |
| PASSREC-09 | P1: Recover account access | Execute | Verified |

**Coverage:** 9 total, 9 mapped to the inline execution plan, 0 unmapped.

**Validation note:** The TLC deterministic Python gates and HEAD-based proof runner could not run because Python and a Git repository are unavailable in this workspace. No commits were created, per the user's standing instruction. Lint, TypeScript, production build, and the browser walks listed below were run directly.

---

## Sources

- User request: "Utilize o TLC spec driven / Faça a funcionalidade de recuperação de senha".
- Existing app sign-in route and callback behavior.
- [Supabase password recovery documentation](https://supabase.com/docs/guides/auth/passwords) defines `resetPasswordForEmail`, the recovery-session flow, `updateUser`, and the non-enumerating response.

---

## Success Criteria

- [ ] Users can request recovery from the existing sign-in screen.
- [ ] Valid recovery links lead to a form that updates the password.
- [ ] Invalid, expired, or failed requests produce usable and privacy-preserving messages.

## Checks

**C1** - The existing sign-in link opens the email recovery form (`PASSREC-01`, AC 1).
Proof: walk - clicked "Esqueceu a senha?" on sign-in; recovery email form appeared.

**C2** - A valid email request calls Supabase Auth with a callback URL targeting `/update-password` (`PASSREC-02`, AC 2).
Proof: walk - submitted an address in the reserved `.invalid` domain; Supabase accepted the request and no email was sent. Callback target and `next` path were confirmed in code.

**C3** - The recovery request displays the same generic confirmation after success (`PASSREC-03`, AC 3).
Proof: walk - the `.invalid` address produced the same generic confirmation shown for any accepted request.

**C4** - A valid callback code reaches the new-password form (`PASSREC-04`, AC 4).
Proof: code review - the callback exchanges the PKCE code, sets a short-lived HTTP-only recovery marker, and redirects to the form. Browser walk not run because it requires opening a valid recovery email link.

**C5** - A successful password update ends the local session and returns to sign-in (`PASSREC-05`, AC 5).
Proof: code review - a valid submission updates the password, signs out the local session, clears the recovery marker, and navigates to sign-in. Browser walk not run because it requires a valid recovery session and changing a real account password.

**C6** - A mismatched password shows validation without updating the password (`PASSREC-06`, AC 6).
Proof: walk - submitted different test values; "As senhas não coincidem." appeared and the form stayed on the page.

**C7** - Supabase failures show a safe error while leaving the recovery screen usable (`PASSREC-07`, AC 7).
Proof: code review - request/update failures show generic error text; expired-session errors return to the recovery request form. Provider failure not induced in browser.

**C8** - An invalid or expired callback returns to password recovery (`PASSREC-08`, AC 8).
Proof: walk - opened the callback without a code; it returned to recovery with the invalid-link message.

**C9** - A direct visit to `/update-password` without a session is redirected to sign-in (`PASSREC-09`, AC 9).
Proof: walk - opened `/update-password` in an isolated browser context; it redirected to `/sign-in`. Code review also verified that the route requires both an authenticated session and the short-lived recovery marker set by the recovery callback.
