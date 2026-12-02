# SalonOS UI audit

Reviewed: 2026-10-30

## Current product surface

The mobile app is an Expo 58 / Expo Router application with authenticated routes for home,
appointments, checkout, customers, sales, business settings, account security, offline
checkout, and synchronization. Shared UI lives under [`src/components`](../src/components);
tokens and theme primitives live under [`src/theme`](../src/theme). Authentication uses
Zustand plus SecureStore, server data uses TanStack Query, and offline cash operations use the
existing encrypted local queue/runtime. The API and web POS are separate workspace apps.

## Strengths to preserve

- Role-aware navigation and permission-gated actions are already wired through the route and
  component surfaces.
- Shared buttons, fields, headers, cards, rows, status badges, dialogs, sheets, states, toast,
  and offline banner components are already used across the mobile routes.
- Loading, empty, error, offline, and uncertain-operation feedback is explicit and documented.
- Safe-area handling and 44dp touch targets are present in navigation and primary controls.
- Checkout, authentication, API contracts, and offline processing are established working
  functionality and must not be rewritten for visual work.

## Findings and Phase 1 actions

| Area | Finding | Action |
| --- | --- | --- |
| Appearance | Existing provider derived only light/dark from the OS; users could not choose or persist an appearance. | Add semantic light, dark, and night palettes with immediate persisted selection. |
| POS catalog | The catalog was rendered as large two-column tiles, which increased scan time and did not visually distinguish unavailable tracked products. | Use compact single-column rows with service/product labels, stock availability, disabled states, and persistent cart access. |
| Tokens | Existing tokens covered core colors, spacing, type, and elevation, but did not name input, navigation, dialog, disabled, focus, divider, or secondary background roles. | Expand the semantic color contract while preserving existing aliases. |
| Shared components | The shared surface was strong but had no reusable theme chooser; consumers rely on `useTheme()` and are safe to migrate incrementally. | Add `AppThemeSelector` and expose it from More in a bottom sheet. |
| Navigation | The custom tab bar is role-aware, safe-area-aware, and highlights nested parent destinations. | Preserve it; use the new navigation tokens as future migration targets. |
| Dashboard | The existing dashboard already gates sales and checkout data by permission and limits actions to the role. | Preserve real-data sections; clarify the summary context as Business today, Till today, or Your day instead of presenting one generic metric label. |
| POS | Checkout is already compact and tokenized in the current implementation; its business logic and API calls are not part of this foundation pass. | Preserve behavior and defer screen-specific refinement to a later phase. |
| Forms and feedback | Inputs, dialogs, sheets, toasts, and state components have accessibility defaults and semantic state colors. | Keep behavior; ensure new appearance controls follow the same defaults. |
| Documentation | Existing design, consistency, offline, and feedback audits document earlier work but not the three-mode appearance requirement. | Add this audit and the product design direction document. |

## Phase 3 interaction audit

| Area | Finding | Action |
| --- | --- | --- |
| Navigation | The five-destination tab bar is appropriate for Home, schedule, POS, customers, and More. Checkout also needs persistent navigation so staff can leave the workflow without relying on Android back. | Preserve destinations and role filtering; keep the footer visible on checkout while the checkout action bar remains above it. |
| Headers | POS, appointments, customers, settings, and nested operational routes use task-specific compact headers or contextual controls. | Preserve route-specific headers and keep the shared header to a 44dp action row plus compact title/description. |
| Forms | Shared fields expose visible labels, semantic focus/error colors, required markers, keyboard configuration, and disabled states. Auth and bottom-sheet forms use Android height avoidance and drag-to-dismiss keyboard behavior. | Keep validation beside the field or form action and preserve values after recoverable errors. |
| Dialogs and sheets | Destructive appointment cancellation uses a dialog; creation, customer details, settings forms, and checkout context use sheets. | Keep consequential confirmation in dialogs and show cancellation failures inline instead of silently rejecting them. |
| Feedback | Existing operation-specific feedback avoids raw transport errors and distinguishes local/offline, pending, and confirmed outcomes. | Add confirmed appointment create/update/cancel toasts while retaining inline validation and pending-operation copy. |
| Accessibility | Shared controls expose button/radio/tab roles, selected/disabled/busy state, live regions, and minimum touch targets. | Continue testing long labels, text scaling, keyboard focus, and all three appearances on small Android layouts. |

## Known limitations

- Appearance restore starts from light until the persisted preference resolves; the provider
  avoids blocking authentication or route hydration to prevent a blank app during startup.
- The browser appearance adapter uses localStorage, while native uses SecureStore. Existing
  session credentials remain governed by their separate storage adapters.
- Some existing screens still use direct layout styling or legacy compatibility exports. They
  remain functional and should be migrated opportunistically, not through a broad rewrite.
- No new inventory, staff scheduling, notification, or reporting features are introduced.

## Phase 4 production verification

### Completed improvements

- Explicit Light, Dark, and Night appearances remain available from More > Appearance and
  persist across restarts using SecureStore on native and localStorage on web.
- Root content surfaces and the system status bar now follow the selected appearance.
- Dialog, bottom-sheet, and toast shadows no longer retain a fixed light-theme shadow color.
- Shared routes continue to consume semantic theme tokens; the final literal-color audit found
  only theme definitions and the platform shadow fallback.
- Checkout retains its dedicated cart/payment action surface while the persistent footer
  remains available for navigating to other workflows.

### Remaining limitations

- No emulator or physical Android device was available in this session, so screenshot-level
  verification of every route, keyboard resize, text scaling, and status-bar contrast remains
  manual work.
- The app does not currently expose a separate System appearance option; the three explicit
  requested appearances are preserved.
- Existing API-backed screens for inventory, staff schedules, refunds, and reports are covered
  by their current real-data states, but do not have dedicated mobile screenshot tests.

### Checks executed

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `git diff --check` — passed.

### Manual testing still required

Test authentication, dashboard, POS catalog/cart/payment/receipt, appointments, customers,
settings, sales/refunds, shifts, sync, dialogs, sheets, toasts, loading/error/empty states,
and permission-restricted routes on a small Android device in Light, Dark, and Night modes.

## Validation plan

Run the repository-standard mobile lint and TypeScript checks after the foundation changes.
Use the existing API and web test suites only when a shared contract is affected; this phase
does not modify those contracts.

## Authentication and onboarding quality pass

### Completed improvements

- Mobile auth layout now uses the full available viewport width, a shorter hero, tighter form
  spacing, and an earlier primary sign-in action so buttons are not lost below the first
  viewport. The scroll view remains available for registration and recovery fields.
- Home now has a compact SalonOS/TODAY header with a real authenticated-user initials avatar;
  tapping it opens Profile. Profile repeats the avatar, account identity, business, and role
  context so the navigation feels personal without introducing decorative data.
- Avatar editing is exposed as an honest capability sheet. Persistent photo upload is not
  enabled because the current API has no avatar field, upload endpoint, or image-picker
  dependency; the UI does not claim that a photo was saved.
- The footer's secondary destination is now presented as Profile with a user icon and active
  label pill. Existing More actions remain grouped inside Profile so account, business, sync,
  appearance, and sign-out controls remain reachable.
- Public authentication entry now follows the supplied reference composition: a cool blue
  abstract hero, rounded white form surface, compact title hierarchy, and clear bottom actions
  across Welcome, Sign in, and Sign up.
- Welcome now uses a compact editorial hierarchy, restrained brand accent, and a charcoal
  primary sign-in action instead of an oversized generic hero.
- Authentication screens use the shared keyboard-safe layout, compact title scale, visible
  required markers, password visibility controls, Android autofill hints, and preserved
  entered values after recoverable errors.
- Sign-in, registration, verification, forgot-password, and reset-password primary actions
  use the auth-specific charcoal button treatment while remaining theme-aware.
- Existing account-enumeration-safe reset and verification copy, session handling, token
  storage, tenant selection, and real API contracts were preserved.

### Supported flow boundary

- Registration currently creates an owner account and its business in one existing backend
  request; no separate first-time business setup wizard was invented.
- Google sign-in is not implemented by the current auth provider and was not presented.
- Employee invitation/onboarding is handled through existing business/staff settings rather
  than a new registration path.
- Session-expired handling remains the existing shared authentication error and redirect
  behavior; no mock authentication state was added.

### Remaining manual testing

Test welcome, sign-in, registration, verification, forgot password, reset password, tenant
selection, session expiry, keyboard navigation, password manager autofill, and long validation
messages on a small Android device in Light, Dark, and Night appearances. Confirm that no
authentication success is reported unless the corresponding API request succeeds.
