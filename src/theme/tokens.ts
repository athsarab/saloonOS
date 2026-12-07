import { Platform, TextStyle } from 'react-native';

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const iconSize = { sm: 16, md: 20, lg: 24 } as const;

export const touch = { min: 44 } as const;

export const control = { button: 48, buttonSm: 44, input: 48, tab: 56 } as const;

export const layout = { screenGutter: spacing.lg, sectionGap: spacing.xxl, cardGap: spacing.md, screenBottomInset: 104, divider: 1 } as const;

const text = (fontSize: number, lineHeight: number, fontWeight: TextStyle['fontWeight']): TextStyle => ({ fontSize, lineHeight, fontWeight });

export const type = {
  display: { ...text(28, 34, '700'), letterSpacing: -0.4 },
  title: { ...text(22, 28, '700'), letterSpacing: -0.2 },
  heading: text(17, 24, '600'),
  body: text(15, 22, '400'),
  bodyStrong: text(15, 22, '600'),
  label: text(14, 20, '500'),
  caption: text(13, 18, '400'),
  micro: text(12, 16, '600'),
  metric: { ...text(24, 30, '700'), fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

// Floating layers and glass surfaces use soft, diffused shadows.
export const elevation = {
  card: Platform.select({
    android: { elevation: 2 },
    default: { shadowColor: '#14131A', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  }),
  glass: Platform.select({
    android: { elevation: 4 },
    default: { shadowColor: '#14131A', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  }),
  overlay: Platform.select({
    android: { elevation: 10 },
    default: { shadowColor: '#101828', shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  }),
} as const;
