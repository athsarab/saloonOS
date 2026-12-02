# SalonOS design direction

Reviewed: 2026-10-29

## Product character

SalonOS uses **Editorial Minimalism + Precision POS**: a quiet, text-led interface that
helps a busy salon team scan, decide, and complete an operation quickly. The product should
feel considered and dependable rather than decorative or dashboard-like.

The supplied POS reference informed the quality bar—compact rows, clear checkout hierarchy,
quiet separators, strong totals, and simple payment choices. SalonOS does not copy its
content, product taxonomy, or unsupported flows.

## Foundation rules

- Use 16dp screen gutters, a compact 4/8/12/16/24/32 spacing scale, and 44dp minimum touch
  targets.
- Use typography and dividers before adding containers. Cards are for grouping or action
  context, not decoration.
- Keep headings compact on mobile; reserve the strongest weight for screen titles, section
  headings, and financial totals.
- Use restrained indigo for actions and selection. Success, warning, danger, and information
  colors communicate state only.
- Keep borders quiet, radii restrained, and elevation limited to dialogs, sheets, and toasts.
- Prefer compact operational rows and contextual actions over large metric tiles or persistent
  floating actions.
- Use text-led layouts unless imagery materially improves recognition.

## Appearance system

The theme provider exposes semantic tokens for light, dark, and night appearances. Light is
the default; dark uses neutral charcoal surfaces; night is deliberately lower-glare and is
not a simple inversion. The selected appearance is persisted with SecureStore on native
platforms and localStorage on web, then applied immediately on selection.

Components must consume `useTheme()` tokens rather than hardcoding light-theme colors. New
components should provide accessible labels, state announcements where appropriate, and
platform-safe touch targets.

## Screen composition

- **POS and checkout:** compact product/service rows, visible quantity controls, clear subtotal
  and total hierarchy, and one primary next action.
- **Operational lists:** search/filter controls followed by dense rows and meaningful
  separators; use empty, loading, error, and offline states explicitly.
- **Settings and forms:** sectioned forms with labels, inline validation, and bottom sheets
  for short contextual creation tasks.
- **Dialogs:** reserve for consequential confirmation. Use bottom sheets for quick choices and
  full screens for complex work.
- **Navigation:** retain the role-aware five-destination tab bar and parent highlighting for
  nested routes.

## Out of scope for Phase 1

This phase establishes the system and applies it to shared primitives plus representative
navigation/settings surfaces. It does not redesign every business screen, invent unsupported
features, or alter API contracts, roles, authentication, checkout rules, or offline behavior.
