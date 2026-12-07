import { PropsWithChildren } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme/ThemeProvider';
import { elevation, layout, radius } from '../theme/tokens';

type GlassSurfaceProps = PropsWithChildren<{
  intensity?: number;
  variant?: 'regular' | 'strong' | 'muted';
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}>;

export function GlassSurface({
  children,
  intensity = 38,
  variant = 'regular',
  elevated = true,
  style,
  contentStyle,
}: GlassSurfaceProps) {
  const { colors } = useTheme();
  const fill =
    variant === 'strong'
      ? colors.glassSurfaceStrong
      : variant === 'muted'
        ? colors.surfaceMuted
        : colors.glassSurface;

  return (
    <View
      style={[
        styles.outer,
        elevated && elevation.glass,
        {
          borderColor: colors.glassBorder,
          borderTopColor: colors.glassHighlight,
        },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={colors.blurTint}
        experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.tint, { backgroundColor: fill }, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: radius.lg,
    borderWidth: layout.divider,
    overflow: 'hidden',
  },
  tint: {
    width: '100%',
  },
});
