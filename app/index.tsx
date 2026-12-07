import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassSurface } from '../src/components/GlassSurface';
import { Screen } from '../src/components/ui';
import { useAuthStore } from '../src/lib/auth';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius, spacing, type } from '../src/theme/tokens';

const SPLASH_DURATION_MS = 2100;

export default function StartingScreen() {
  const { colors } = useTheme();
  const { hydrated, accessToken } = useAuthStore();
  const [introDone, setIntroDone] = useState(false);

  const logoScale = useSharedValue(0.76);
  const logoOpacity = useSharedValue(0);
  const haloScale = useSharedValue(0.9);
  const haloOpacity = useSharedValue(0.35);
  const progress = useSharedValue(0);

  useEffect(() => {
    logoOpacity.set(withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));
    logoScale.set(withSpring(1, { damping: 14, stiffness: 180, mass: 0.8 }));

    haloScale.set(
      withRepeat(
        withSequence(
          withTiming(1.12, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.94, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      ),
    );
    haloOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.6, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.25, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      ),
    );

    progress.set(withDelay(220, withTiming(1, { duration: SPLASH_DURATION_MS - 300, easing: Easing.inOut(Easing.cubic) })));

    const timer = setTimeout(() => setIntroDone(true), SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [haloOpacity, haloScale, logoOpacity, logoScale, progress]);

  useEffect(() => {
    if (!introDone || !hydrated) return;
    router.replace(accessToken ? '/(app)' : '/welcome');
  }, [accessToken, hydrated, introDone]);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const haloAnimatedStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));

  const progressAnimatedStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <View style={styles.emblemStage}>
            <Animated.View style={[styles.haloOuter, { borderColor: colors.primarySoft, backgroundColor: colors.primarySoft }, haloAnimatedStyle]} />
            <Animated.View style={[styles.haloInner, { borderColor: colors.glassBorder }]} />

            <Animated.View style={logoAnimatedStyle}>
              <GlassSurface variant="strong" intensity={56} style={styles.logoCard} contentStyle={styles.logoCardInner}>
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.0)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Image source={require('../assets/logo 2.png')} style={styles.logo} resizeMode="cover" />
              </GlassSurface>
            </Animated.View>
          </View>

          <Animated.View entering={FadeInDown.duration(420).delay(220)} style={styles.copy}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>KLYVERO</Text>
            <Text accessibilityRole="header" style={[styles.brand, { color: colors.text }]}>SalonOS</Text>
            <Text style={[type.body, styles.tagline, { color: colors.textMuted }]}>Studio precision for modern salons</Text>
          </Animated.View>
        </View>

        <Animated.View entering={FadeInUp.duration(360).delay(320)} style={styles.footer}>
          <GlassSurface variant="regular" intensity={34} elevated={false} style={styles.progressTrack} contentStyle={styles.progressTrackInner}>
            <Animated.View style={[styles.progressFill, { backgroundColor: colors.primary }, progressAnimatedStyle]} />
          </GlassSurface>
          <Text style={[type.caption, { color: colors.textSubtle }]}>Preparing your workspace…</Text>
        </Animated.View>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl },
  center: { alignItems: 'center', flex: 1, gap: spacing.xxl, justifyContent: 'center' },
  emblemStage: { alignItems: 'center', height: 184, justifyContent: 'center', width: 184 },
  haloOuter: { borderRadius: 92, borderWidth: 1, height: 176, position: 'absolute', width: 176 },
  haloInner: { borderRadius: 72, borderWidth: 1, height: 140, position: 'absolute', width: 140 },
  logoCard: { borderRadius: 34 },
  logoCardInner: { alignItems: 'center', height: 112, justifyContent: 'center', padding: spacing.sm, width: 112 },
  logo: { borderRadius: 26, height: 96, width: 96 },
  copy: { alignItems: 'center', gap: spacing.xs },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 2.8 },
  brand: { fontSize: 36, fontWeight: '700', letterSpacing: -0.9 },
  tagline: { marginTop: spacing.xxs, textAlign: 'center' },
  footer: { alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.md },
  progressTrack: { borderRadius: radius.pill, width: 180 },
  progressTrackInner: { height: 6, overflow: 'hidden', width: 180 },
  progressFill: { borderRadius: radius.pill, height: '100%' },
});
