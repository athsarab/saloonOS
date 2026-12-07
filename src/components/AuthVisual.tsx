import { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { iconSize, radius, spacing, type } from '../theme/tokens';

type AuthVisualProps = {
  children?: ReactNode;
  back?: () => void;
  compact?: boolean;
};

export function AuthVisual({ children, back, compact = false }: AuthVisualProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.hero, compact ? styles.compact : styles.fullHero, { backgroundColor: colors.primaryDeep }]}>
      <LinearGradient
        colors={[colors.primary, colors.primaryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.orb, styles.orbTop, { backgroundColor: 'rgba(255,255,255,0.16)' }]} />
      <View style={[styles.orb, styles.orbLight, { backgroundColor: 'rgba(255,255,255,0.12)' }]} />
      <View style={[styles.orb, styles.orbBottom, { backgroundColor: 'rgba(255,255,255,0.10)' }]} />
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={back}
          style={({ pressed }) => [styles.back, { opacity: pressed ? 0.75 : 1 }]}
        >
          <ArrowLeft color={colors.onPrimary} size={iconSize.md} />
          <Text style={[type.label, { color: colors.onPrimary }]}>Back</Text>
        </Pressable>
      ) : (
        <View style={styles.brand}>
          <Image source={require('../../assets/logo 2.png')} style={styles.logo} />
          <View>
            <Text style={[styles.eyebrow, { color: colors.onPrimary }]}>KLYVERO</Text>
            <Text style={[type.heading, { color: colors.onPrimary }]}>SalonOS</Text>
          </View>
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', position: 'relative' },
  fullHero: { borderBottomLeftRadius: radius.xl + 4, borderBottomRightRadius: radius.xl + 4, minHeight: 420, zIndex: 0 },
  compact: { borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, minHeight: 196 },
  brand: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm + 2, left: spacing.xl, position: 'absolute', top: spacing.xl },
  logo: { borderColor: 'rgba(255,255,255,0.35)', borderRadius: radius.md, borderWidth: 1, height: 42, width: 42 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, opacity: 0.8 },
  back: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.28)', borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', gap: spacing.xs, left: spacing.lg, minHeight: 40, paddingHorizontal: spacing.md, position: 'absolute', top: spacing.lg },
  orb: { borderRadius: radius.pill, position: 'absolute' },
  orbTop: { height: 160, left: -48, top: -62, width: 160 },
  orbLight: { height: 220, right: -66, top: -72, width: 220 },
  orbBottom: { bottom: -132, height: 280, left: 40, width: 280 },
});
