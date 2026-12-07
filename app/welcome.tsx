import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../src/components/AppButton';
import { AuthVisual } from '../src/components/AuthVisual';
import { GlassSurface } from '../src/components/GlassSurface';
import { FadeInSection } from '../src/components/Motion';
import { Screen } from '../src/components/ui';
import { useAuthStore } from '../src/lib/auth';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius, spacing, type } from '../src/theme/tokens';

export default function WelcomeScreen() {
  const { colors } = useTheme();
  const { hydrated, accessToken } = useAuthStore();
  if (hydrated && accessToken) return <Redirect href="/(app)" />;

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <AuthVisual>
            <View style={styles.welcomeCopy}>
              <Text accessibilityRole="header" style={[type.display, { color: colors.onPrimary }]}>Welcome to SalonOS</Text>
              <Text style={[type.body, { color: colors.onPrimary, opacity: 0.88 }]}>Run appointments, customers and payments with confidence.</Text>
            </View>
          </AuthVisual>
          <FadeInSection delay={60} style={styles.actionsWrap}>
            <GlassSurface variant="strong" intensity={56} style={styles.actionsCard} contentStyle={styles.actions}>
              <AppButton label="Sign in" variant="primary" onPress={() => router.push('/login')} />
              <AppButton label="Sign up" variant="secondary" onPress={() => router.push('/register')} />
            </GlassSurface>
          </FadeInSection>
        </View>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { alignSelf: 'center', flex: 1, justifyContent: 'space-between', maxWidth: 440, width: '100%' },
  welcomeCopy: { bottom: 72, gap: spacing.md, left: spacing.xl, position: 'absolute', right: spacing.xl },
  actionsWrap: { marginHorizontal: spacing.md, marginTop: -spacing.xl, marginBottom: spacing.lg, zIndex: 2 },
  actionsCard: { borderRadius: radius.xl + 4 },
  actions: { gap: spacing.md, padding: spacing.xl },
});
