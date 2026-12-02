# SalonOS feedback audit

Reviewed: 2026-10-29

## Centralized feedback contract

User-facing operation copy lives in [`src/lib/feedback.ts`](../src/lib/feedback.ts).
Request failures are normalized through `feedbackError()`, which:

- maps authorization, timeout, rate-limit, server, and connectivity failures to concise,
  actionable language;
- does not expose API URLs, stack traces, transport errors, or server internals;
- preserves operation-specific status overrides for authentication, appointments, payments,
  refunds, and business selection.

`friendlyError()` remains as a compatibility wrapper for existing forms and now delegates to
the same normalizer.

## Audited message categories

| Category | Surfaces audited | Result |
| --- | --- | --- |
| Authentication | Sign in, registration, verification, forgot/reset password, session expiry | Shared error mapping and inline field/root errors |
| Validation | Auth, appointment, customer, branch, catalog, staff, checkout, refunds, offline cash | Inline validation remains beside the field or form action |
| Loading | Session restore, lists, reports, sheets, offline preparation and synchronization | Existing loading states retained; no success copy during loading |
| Permissions | Role-gated menus, API 403 responses, refund and settings actions | Shared permission message; menus remain role-filtered |
| Appointments | Load, save, conflict, cancellation flows | Conflict copy explains the next action |
| Payments | Quote, cash/bank payment, shift open/close, transfer verification | Confirmation copy is shown only after the mutation resolves |
| Refunds | Offline restriction, validation, mutation failure, uncertain confirmation | No cash payout instruction when confirmation is uncertain |
| Offline cash | Local save, provisional receipt, queue, retry, rejected/conflicted records | Local save is never described as server-confirmed |
| Synchronization | Pending, retry, blocked, rejected, conflicted, server confirmation | Pending copy explicitly says “waiting to sync”; final confirmation requires server state |
| Sharing/printing | Receipts and bills from POS, Sales, and Offline checkout | Failures state that the financial record remains saved |

## Feedback behavior rules

- Inline validation stays in the form and explains how to fix the field.
- Toasts are used for brief, noncritical feedback such as customer creation and receipt-share
  outcomes.
- Dialogs are used for sign-out, cancellation, refunds, and other consequential decisions.
- Server mutations only show confirmed success after the response is accepted.
- Offline cash only shows local-save success after the encrypted local database commit returns.
- Offline receipts remain provisional until the synchronization response is `synchronized`.
- Uncertain payment/refund responses retain the same request/cart and instruct the user not to
  create a duplicate operation.

## Tests

Focused coverage is in
[`apps/api/test/feedback-copy.spec.ts`](../apps/api/test/feedback-copy.spec.ts). It verifies
permission/server mapping, operation-integrity wording, pending-versus-confirmed synchronization
copy, and suppression of technical transport errors.
