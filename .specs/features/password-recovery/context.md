# Password Recovery Context

**Gathered:** 2026-11-27
**Spec:** `.specs/features/password-recovery/spec.md`
**Status:** Implemented locally; end-to-end recovery link walk pending

---

## Feature Boundary

Complete the existing "Esqueceu a senha?" link with an email recovery request and a secure new-password flow using Supabase Auth.

---

## Implementation Decisions

### Authentication provider

- Use Supabase Auth's native recovery email, PKCE callback, and authenticated password update.
- The existing `/auth/callback` route already exchanges PKCE codes and supports an internal `next` path.
- The reset email redirects through `/auth/callback?next=/update-password`.

### Recovery request privacy

- Always show the same confirmation after a syntactically valid email request, whether or not the account exists, to avoid account enumeration.
- Show a generic service error if Supabase fails to accept the request.

### New password

- Require at least 8 characters, matching the current sign-up form.
- Require a confirmation field to match before calling Supabase Auth.
- After a successful change, sign out the recovery session and return to sign-in.
- User: "Voltar ao login (Recomendado)".

### Invalid or expired link

- If the callback cannot exchange the recovery code, return to the recovery request page with a message to request a new link.
- The new-password route requires both an authenticated Supabase session and a short-lived, HTTP-only recovery marker set only by the successful recovery callback. The marker is cleared after the password update attempt or successful change.

### Agent's Discretion

- Reuse the current auth inputs, buttons, styling, and Supabase browser client.
- Keep email delivery in Supabase Auth; billing reminder email configuration is separate.

### Declined / Undiscussed Gray Areas → Assumptions

- None.

---

## Specific References

- Existing sign-in link: `src/app/(auth)/sign-in/page.tsx`.
- Existing PKCE callback: `src/app/auth/callback/route.ts`.
- [Supabase password recovery documentation](https://supabase.com/docs/guides/auth/passwords).

---

## Deferred Ideas

None - discussion stayed within password recovery.

## Verification Limits

- Lint, TypeScript, production build, and the UI walk for request, generic confirmation, mismatch, invalid-link, and no-session redirect passed.
- A real recovery email link and password change were not exercised to avoid changing a real account password.
- Delivery depends on the Supabase Auth email provider, SMTP configuration, and the app callback URL being allowed in the Supabase Auth URL configuration.
