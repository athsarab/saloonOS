# SalonOS screen-by-screen UI consistency report

Reviewed: 2026-10-29

## Review standard

The reference implementation is the shared system in [`src/theme/`](../src/theme/) and
[`src/components/`](../src/components/): white-first surfaces, muted indigo primary actions,
semantic status colors, platform typography, 16dp screen gutters, tokenized spacing/radii,
44dp minimum touch targets, safe-area-aware layouts, and role-aware navigation.

The supplied visual references informed the direction: compact page headers, quiet gray
dividers, clean white cards, readable totals, restrained indigo selection, and a clear bottom
navigation. Their example text, data, and unsupported features were not copied.

## Route inventory and findings

| Route | Surface | Current consistency | Findings and action |
| --- | --- | --- | --- |
| `/` | Welcome | Consistent | Shared `AuthLayout`-style primitives, tokenized colors, session redirect. |
| `/login` | Sign in | Consistent | Shared fields, validation, password visibility, autofill, guarded submit. |
| `/register` | Registration | Consistent | Shared fields and validation; no functional changes required. |
| `/verify-email` | Verification | Improved | Informational panel used a literal radius; normalized to `radius.md`. |
| `/forgot-password` | Password recovery | Consistent | Success state uses shared card/buttons and actionable next steps. |
| `/reset-password` | Password reset | Consistent | Shared form, validation, password visibility, and success state. |
| `/business-selection` | Business picker | Consistent | Loading, empty, error, role label, and guarded selection are present. |
| `/(app)` | Authenticated navigator | Consistent | Five destinations, `backBehavior="history"`, custom safe-area tab bar. |
| `/(app)/index` | Home | Consistent | Shared header, cards, status badges, refresh, empty/error states. |
| `/(app)/appointments` | Appointments | Consistent | Tokenized controls, filters, list cards, sheets, dialogs, and role-gated create action. |
| `/(app)/checkout` | POS | Normalized | Legacy surface had 26–28px/800 headings, 20–24px radii, and literal spacing. Normalized layout tokens while preserving checkout logic. |
| `/(app)/customers` | Customers | Consistent | Shared search, list rows, avatar, sheet, status badge, and form states. |
| `/(app)/more` | More | Consistent | Grouped role-aware menu, safe sign-out confirmation, and nested-route parent highlighting. |
| `/(app)/sales` | Sales and reports | Normalized | Legacy headings, chips, report spacing, and transaction cards were outside the system scale. |
| `/(app)/settings` | Business settings | Consistent | Permission-gated branch, catalog, and staff actions; shared cards/forms. |
| `/(app)/sync` | Offline and sync | Normalized | Legacy 20px gutters, 28px title, and literal chip spacing replaced with system tokens. |
| `/(app)/offline-checkout` | Offline cash till | Normalized | Legacy card/chip radii, padding, and typography aligned with POS tokens; provisional status remains explicit. |
| `/(app)/account-security` | Account security | Consistent | Shared header, cards, inline error, and destructive dialog. |

## Navigation and accessibility checks

- Bottom navigation remains Home, Appointments, POS, Customers, More.
- POS remains permission-gated; nested routes highlight their parent destination.
- Nested screens use `AppHeader` back behavior with a safe fallback.
- All inspected screens use top safe-area handling; the tab bar accounts for bottom insets.
- Shared buttons, fields, list rows, dialogs, and status badges meet the touch-target and
  accessibility-label requirements.
- No mock data or API behavior was changed.

## Remaining product-scope limitations

The mobile API does not currently expose dedicated screens for inventory management,
notifications, help/support, service catalog browsing, or staff schedules. Those routes were
not invented during this consistency pass.
