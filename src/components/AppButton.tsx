import { ReactNode } from 'react';
import { ActivityIndicator, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedPressable } from './Motion';
import { useTheme } from '../theme/ThemeProvider';
import { control, radius, spacing, type } from '../theme/tokens';

export type AppButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'auth';

export type AppButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: AppButtonVariant;
  size?: 'md' | 'sm';
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function AppButton({ label, variant = 'primary', size = 'md', loading, disabled, icon, fullWidth = true, style, accessibilityLabel, ...props }: AppButtonProps) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const isGradient = variant === 'primary' || variant === 'auth';
  const palette = {
    primary: { background: colors.primary, text: colors.onPrimary, border: 'rgba(255,255,255,0.22)' },
    secondary: { background: colors.glassSurfaceStrong, text: colors.text, border: colors.glassBorder },
    ghost: { background: 'transparent', text: colors.primary, border: 'transparent' },
    danger: { background: colors.danger, text: colors.onDanger, border: 'rgba(255,255,255,0.18)' },
    auth: { background: colors.primary, text: colors.onPrimary, border: 'rgba(255,255,255,0.22)' },
  }[variant];

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      hitSlop={size === 'sm' ? 4 : undefined}
      scaleTo={0.97}
      haptic={variant === 'ghost' ? false : 'light'}
      style={[
        fullWidth ? styles.full : styles.inline,
        style,
      ]}
      {...props}
    >
      <View
        style={[
          styles.frame,
          size === 'sm' ? styles.sm : styles.md,
          {
            backgroundColor: isGradient ? colors.primary : palette.background,
            borderColor: palette.border,
            borderTopColor: variant === 'secondary' ? colors.glassHighlight : palette.border,
            opacity: disabled && !loading ? 0.45 : 1,
          },
        ]}
      >
        {isGradient ? (
          <LinearGradient
            pointerEvents="none"
            colors={[colors.primary, colors.primaryDeep]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {loading ? <ActivityIndicator color={palette.text} /> : (
          <View style={styles.content}>
            {icon}
            <Text numberOfLines={1} style={[size === 'sm' ? type.label : type.bodyStrong, { color: palette.text }]}>{label}</Text>
          </View>
        )}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, justifyContent: 'center', minWidth: control.button, overflow: 'hidden', paddingHorizontal: spacing.lg },
  md: { height: control.button, minHeight: control.button },
  sm: { height: control.buttonSm, minHeight: control.buttonSm, paddingHorizontal: spacing.md },
  full: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start', flexShrink: 0 },
  content: { alignItems: 'center', flexDirection: 'row', flexShrink: 0, gap: spacing.sm },
});
