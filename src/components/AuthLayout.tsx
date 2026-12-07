import { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { AppHeader } from './AppHeader';
import { AuthVisual } from './AuthVisual';
import { GlassSurface } from './GlassSurface';
import { FadeInSection } from './Motion';
import { Screen } from './ui';

type AuthLayoutProps = PropsWithChildren<{
  title: string;
  description?: string;
  /** Show a back arrow instead of the logo. */
  onBack?: () => void;
  footer?: ReactNode;
}>;

/** Keyboard-safe, scrollable frame shared by the sign-in and onboarding screens. */
export function AuthLayout({ title, description, onBack, footer, children }: AuthLayoutProps) {
  useTheme();
  return (
    <Screen>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
            <View style={styles.inner}>
              <AuthVisual compact back={onBack} />
              <FadeInSection delay={40} style={styles.panelWrap}>
                <GlassSurface variant="strong" intensity={54} style={styles.panel} contentStyle={styles.panelContent}>
                  <AppHeader size="screen" title={title} description={description} />
                  <View style={styles.body}>{children}</View>
                </GlassSurface>
              </FadeInSection>
            </View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: spacing.xxl },
  inner: { alignSelf: 'center', gap: 0, maxWidth: 440, width: '100%' },
  panelWrap: { marginHorizontal: spacing.md, marginTop: -spacing.xl, zIndex: 2 },
  panel: { borderRadius: radius.xl + 4 },
  panelContent: { gap: spacing.lg, padding: spacing.xl },
  body: { gap: spacing.md },
  footer: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, justifyContent: 'center', paddingTop: spacing.xxl },
});
