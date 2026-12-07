import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { GlassSurface } from './GlassSurface';
import { AnimatedPressable } from './Motion';
import { radius, spacing } from '../theme/tokens';

type AppCardProps = PropsWithChildren<{
  /** Set false for cards that hold edge-to-edge list rows. */
  padded?: boolean;
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}>;

export function AppCard({ children, padded = true, muted, style, onPress, accessibilityLabel }: AppCardProps) {
  const surface = (
    <GlassSurface
      variant={muted ? 'muted' : 'regular'}
      intensity={muted ? 26 : 42}
      style={[styles.card, style]}
      contentStyle={padded ? styles.padded : undefined}
    >
      {children}
    </GlassSurface>
  );

  if (!onPress) return surface;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      scaleTo={0.982}
      haptic="light"
    >
      {surface}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg },
  padded: { gap: spacing.md, padding: spacing.lg },
});
